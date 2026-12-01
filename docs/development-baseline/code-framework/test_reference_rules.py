import unittest
from reference_rules import *
class Rules(unittest.TestCase):
 def row(self,u,j,v='VALID',review=True):return dict(unit=u,judgment=j,validity=v,review_complete=review)
 def test_quality_priority(self):
  r=[self.row('a','FAIL')];self.assertEqual(conclusion({'a'},r,False),'INCONCLUSIVE');self.assertEqual(conclusion({'a'},r,True),'BLOCK');self.assertEqual(conclusion({'a'},r,True,False),'BLOCK')
 def test_formal_gaps_and_non_quality_paths(self):
  r=[self.row('a','PASS')]
  self.assertEqual(conclusion({'a'},r,True,False),'INCONCLUSIVE')
  self.assertEqual(conclusion({'a'},r,True,statistics_ready=False),'INCONCLUSIVE')
  self.assertEqual(conclusion({'a'},r,True,qualification_ready=False),'INCONCLUSIVE')
  self.assertIsNone(conclusion({'a'},r,True,formal=False))
  self.assertIsNone(conclusion({'a'},r,True,purpose='REFERENCE_LOCK'))
  self.assertEqual(conclusion({'a'},[self.row('a','FAIL',review=False)],True),'INCONCLUSIVE')
 def test_coverage_not_pass_rate(self):
  r=[self.row('a','PASS'),self.row('b','UNKNOWN')];self.assertEqual(coverage({'a','b'},r),(1,2,.5));r[1]=self.row('b','FAIL');self.assertEqual(coverage({'a','b'},r),(2,2,1));self.assertEqual(conclusion({'a','b'},r,True),'BLOCK')
 def test_duplicates_and_zero(self):
  r=[self.row('a','PASS')]*3+[self.row('b','PASS','PENDING')];self.assertEqual(coverage({'a','b'},r),(1,2,.5));self.assertEqual(coverage(set(),r),(0,0,None));self.assertEqual(conclusion(set(),[],True),'INCONCLUSIVE')
 def test_dag(self):
  self.assertEqual(topological([dict(key='b',depends_on=['a']),dict(key='a',depends_on=[])]),['a','b'])
  for nodes in [[dict(key='a',depends_on=['z'])],[dict(key='a',depends_on=['b']),dict(key='b',depends_on=['a'])]]:
   with self.assertRaises(ValueError):topological(nodes)
 def test_generation(self):
  self.assertFalse(can_write(dict(generation='old',epoch=9),'new',9,1,10));self.assertFalse(can_write(dict(generation='new',epoch=8),'new',9,1,10));self.assertTrue(can_write(dict(generation='new',epoch=9),'new',9,1,10))
 def test_pack_conflict(self):
  r=[dict(priority=1,state='PUBLISHED',pack_version_id='default'),dict(department='d',priority=0,state='PUBLISHED',pack_version_id='dept')];self.assertEqual(match_pack(r,'d','b'),'dept');r.append(dict(r[-1]));
  with self.assertRaises(ValueError):match_pack(r,'d','b')
 def test_budget_example(self):
  L,C,P,R=1000,0,0,600;self.assertEqual(L-C-P-R,400);self.assertLess(L-C-P-R,500)
  R,P=400,200;self.assertEqual(L-C-P-R,400);P,C=0,180;self.assertEqual(L-C-P-R,420);R=100;self.assertEqual(L-C-P-R,720);R,C=0,300;self.assertEqual(L-C-P-R,700)
if __name__=='__main__':unittest.main()
