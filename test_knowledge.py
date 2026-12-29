import unittest, base64, io, json
from pathlib import Path
from unittest.mock import patch
import knowledge as k

class KnowledgeTests(unittest.TestCase):
    def setUp(self):
        uri="file:note-tests?mode=memory&cache=shared"
        connect=k.sqlite3.connect
        anchor=connect(uri,uri=True)
        self.addCleanup(anchor.close)
        mock=patch.object(k.sqlite3,"connect",lambda path:connect(uri,uri=True))
        mock.start()
        self.addCleanup(mock.stop)
        p=patch.multiple(k,HOME=Path.cwd(),MODEL="",EMBED="",KEY="")
        p.start()
        self.addCleanup(p.stop)

    def send(self,op,**args):
        return json.loads(k.handle(json.dumps(dict(op=op,**args)).encode()))

    def load(self,text="磁盘损坏需要恢复备份"):
        return self.send("upload",name="a.md",raw=base64.b64encode(text.encode()).decode())

    def test_local(self):
        self.load()
        self.assertEqual(self.send("state")["files"],[["a.md",1]])
        self.assertIn("备份",self.send("ask",q="硬盘坏了")["turns"][0][1])
        self.assertEqual(self.send("clear")["turns"],[])
        self.assertEqual(self.send("remove",name="a.md")["files"],[])

    def test_replace(self):
        self.load()
        self.assertIn("error",self.load(""))
        self.assertEqual(len(self.send("state")["files"]),1)
        self.load("苹果")
        self.assertFalse(self.send("ask",q="天气")["turns"][0][2])

    def test_docx(self):
        import docx
        d=docx.Document()
        d.add_paragraph("测试文字")
        d.add_table(1,1).cell(0,0).text="表格"
        f=io.BytesIO()
        d.save(f)
        self.assertEqual(len(k.chunks("a.docx",f.getvalue())),2)

    def test_pdf(self):
        from pypdf import PdfWriter
        from pypdf.generic import NameObject,DecodedStreamObject,DictionaryObject
        pdf=PdfWriter()
        page=pdf.add_blank_page(200,200)
        font=DictionaryObject({NameObject("/Type"):NameObject("/Font"),NameObject("/Subtype"):NameObject("/Type1"),NameObject("/BaseFont"):NameObject("/Helvetica")})
        page["/Resources"][NameObject("/Font")]=DictionaryObject({NameObject("/F1"):font})
        stream=DecodedStreamObject()
        stream.set_data(b"BT /F1 12 Tf 10 100 Td (test) Tj ET")
        page[NameObject("/Contents")]=stream
        f=io.BytesIO()
        pdf.write(f)
        self.assertEqual(k.chunks("a.pdf",f.getvalue())[0],("第 1 页","test"))

    def test_model(self):
        with patch.object(k,"MODEL","mock"),patch.object(k,"EMBED","mock"),patch.object(k,"model") as m:
            m.side_effect=lambda path,data: ({"data":[{"index":0,"embedding":[1,0]}]} if path=="embeddings" else {"choices":[{"message":{"content":"恢复 [1]"}}]})
            self.load()
            self.send("ask",q="磁盘")
            self.assertEqual(self.send("ask",q="如何恢复")["turns"][-1][1],"恢复 [1]")
            self.assertEqual(len(m.call_args.args[1]["messages"]),4)

    def test_alias_weights(self):
        self.assertEqual(k.query_weights("硬盘"), {"硬盘":1, "磁盘":0.5})
        self.assertEqual(k.query_weights("磁盘 硬盘 磁盘"), {"硬盘":1, "磁盘":1})
        self.assertNotIn("边界", k.query_weights("临界温度"))

    def test_bm25_without_vector_matches(self):
        rows = [("a", "L1", "磁盘", "{}"), ("b", "L2", "硬盘", "{}")]
        for term in ("硬盘", "磁盘"):
            hits = k.rank(rows, term)
            self.assertEqual(hits[0]["text"], term)
            self.assertAlmostEqual(hits[0]["bm25"], 2*hits[1]["bm25"], delta=0.002)
        rows = [("a", "L1", "边界值测试", "{}")]
        self.assertTrue(k.rank(rows, "临界点怎么挑"))

    def test_origin(self):
        self.assertFalse(k.allowed({"host":"example.com"}))

if __name__=="__main__":
    unittest.main()
