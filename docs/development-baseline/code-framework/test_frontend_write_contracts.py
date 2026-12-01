"""Schema examples for the final budget and review-claim contracts.

These tests validate transport shapes, not a running authorization service or DB.
Actor separation, CAS races and ledger atomicity need the owner WP integration tests.
"""
import copy
import json
import unittest
from pathlib import Path

from jsonschema import Draft202012Validator, FormatChecker

D = Path(__file__).resolve().parents[1]
API = json.loads((D / 'contracts/openapi.json').read_text())
UUID = '00000000-0000-4000-8000-000000000001'
UUID2 = '00000000-0000-4000-8000-000000000002'
HASH = 'a' * 64


def errors(name, value):
    schema = {'$schema': 'https://json-schema.org/draft/2020-12/schema',
              '$ref': '#/components/schemas/' + name, 'components': API['components']}
    return list(Draft202012Validator(schema, format_checker=FormatChecker()).iter_errors(value))


def budget():
    return {'account_key': 'project-evaluation-2027-q1', 'currency': 'CNY',
            'limit_amount': '12000.123456789012',
            'pricing_ref': {'id': UUID, 'version': '1', 'content_hash': HASH},
            'cycle_start': '2027-01-01T00:00:00Z', 'cycle_end': '2027-04-01T00:00:00Z',
            'expected_version': 0,
            'request_ref': {'kind': 'budget_request', 'id': UUID, 'version': 1, 'hash': HASH},
            'approval_ref': {'kind': 'budget_approval', 'id': UUID2, 'version': 1, 'hash': HASH},
            'reason': '依已核实季度申请设置额度'}


class FrontendWriteContractTests(unittest.TestCase):
    def test_budget_create_and_cas_update_shapes(self):
        item = budget()
        self.assertFalse(errors('op065Request', item))
        item['expected_version'] = 7
        self.assertFalse(errors('op065Request', item))

    def test_budget_requires_cycle_version_and_authoritative_references(self):
        for field in ['cycle_start', 'cycle_end', 'expected_version', 'request_ref', 'approval_ref']:
            with self.subTest(missing=field):
                item = budget()
                del item[field]
                self.assertTrue(errors('op065Request', item))

    def test_budget_references_require_exact_kind_id_revision_and_hash(self):
        for field in ['request_ref', 'approval_ref']:
            for key in ['kind', 'id', 'version', 'hash']:
                with self.subTest(reference=field, missing=key):
                    item = budget()
                    del item[field][key]
                    self.assertTrue(errors('op065Request', item))
            for key, invalid in [('kind', ''), ('id', 'not-a-uuid'), ('version', '1'),
                                 ('version', -1), ('hash', 'a' * 63), ('content_hash', HASH)]:
                with self.subTest(reference=field, key=key, invalid=invalid):
                    item = budget()
                    item[field][key] = invalid
                    self.assertTrue(errors('op065Request', item))

    def test_budget_decimal_precision_and_no_float_or_negative(self):
        for amount in ['0', '0.01', '999999999999999999.123456789012']:
            with self.subTest(valid=amount):
                item = budget()
                item['limit_amount'] = amount
                self.assertFalse(errors('op065Request', item))
        for amount in [0.1, '-1', '1.1234567890123', '1000000000000000000', '1e3', 'NaN']:
            with self.subTest(invalid=amount):
                item = budget()
                item['limit_amount'] = amount
                self.assertTrue(errors('op065Request', item))

    def test_budget_does_not_accept_client_declared_approval_actor(self):
        item = budget()
        item['approved_by'] = 'caller-selected-approver'
        self.assertTrue(errors('op065Request', item))
        item = budget()
        item['expected_version'] = -1
        self.assertTrue(errors('op065Request', item))

    def test_claim_is_explicit_and_has_no_opinion_payload(self):
        self.assertFalse(errors('op028Request', {'action': 'CLAIM', 'expected_version': 3}))
        for item in [{'action': 'CLAIM'},
                     {'action': 'CLAIM', 'expected_version': 3, 'metrics': []},
                     {'action': 'CLAIM', 'expected_version': 3, 'reviewer_id': 'someone-else'}]:
            with self.subTest(invalid=item):
                self.assertTrue(errors('op028Request', item))

    def test_empty_draft_is_valid_but_empty_submission_is_not(self):
        item = {'expected_version': 3, 'submit': False, 'metrics': [], 'rationale': ''}
        self.assertFalse(errors('op028Request', item))
        item['action'] = 'SAVE_DRAFT'
        self.assertFalse(errors('op028Request', item))
        item['submit'] = True
        item['action'] = 'SUBMIT'
        self.assertTrue(errors('op028Request', item))
        item['metrics'] = [{'metric_version_id': UUID, 'judgment': 'UNKNOWN', 'validity': 'PENDING',
                            'reason': '缺少判定所需原始状态记录', 'evidence_ids': [], 'material_hash': HASH}]
        self.assertFalse(errors('op028Request', item))
        del item['action']
        self.assertFalse(errors('op028Request', item), 'legacy submit=true remains valid')

    def test_claim_response_cannot_fabricate_an_opinion(self):
        item = {'action': 'CLAIM', 'assignment_state': 'IN_REVIEW', 'opinion_ids': [], 'row_version': 4}
        self.assertFalse(errors('op028Response', item))
        item['opinion_ids'] = [UUID]
        self.assertTrue(errors('op028Response', item))
        item['opinion_ids'] = []
        item['assignment_state'] = 'SUBMITTED'
        self.assertTrue(errors('op028Response', item))

    def test_submission_response_references_real_submitted_revisions(self):
        item = {'action': 'SUBMIT', 'assignment_state': 'SUBMITTED', 'opinion_ids': [UUID], 'row_version': 5}
        self.assertFalse(errors('op028Response', item))
        item['opinion_ids'] = []
        self.assertTrue(errors('op028Response', item))


if __name__ == '__main__':
    unittest.main()
