# Purpose: unit test for the test model.

from app.models.question import Question
from app.models.test import Test
from app.models.user import User

def q(qid):
    return Question(question_id=qid, prompt=f"Q{qid}", context={}, scoring_criteria={})

def test_add_remove_reorder_questions():
    test = Test(test_id="stock-controller", title="Stock Controller")
    for qid in (1, 3, 9):
        test.add_question(q(qid))
    test.add_question(q(3))
    assert test.question_ids == [1, 3, 9]
    assert [link.position for link in test.question_links] == [0, 1, 2]
    test.add_question(q(5), position=1)
    assert test.question_ids == [1, 5, 3, 9]
    assert test.remove_question(5) is True
    assert test.remove_question(42) is False
    assert test.question_ids == [1, 3, 9]
    assert [link.position for link in test.question_links] == [0, 1, 2]
    test.reorder_questions([9, 1])
    assert test.question_ids == [9, 1, 3]
    assert [link.position for link in test.question_links] == [0, 1, 2]
    assert [question.question_id for question in test.get_questions()] == [9, 1, 3]

def test_author_falls_back_for_seeded_tests():
    assert Test(test_id="a", title="A").author == "JominiLbrary"
    assert Test(test_id="b", title="B", creator=User(email="x@y.z", display_name="Jomini")).author == "Jomini"
    assert Test(test_id="c", title="C", creator=User(email="x@y.z")).author == "x"
