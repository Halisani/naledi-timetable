import requests
import sys
import json
from datetime import datetime

class TimetableAPITester:
    def __init__(self, base_url="https://scheduleforge-1.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_entities = {
            'admin_id': None,
            'grade_ids': [],
            'class_ids': [],
            'subject_ids': [],
            'teacher_ids': [],
            'timetable_entry_ids': []
        }

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    if isinstance(response_data, dict) and 'id' in response_data:
                        print(f"   Created entity ID: {response_data['id']}")
                    return True, response_data
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Response: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_admin_registration(self):
        """Test admin registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        admin_data = {
            "email": f"admin_{timestamp}@naledi.co.za",
            "password": "TestPass123!",
            "name": f"Test Admin {timestamp}"
        }
        
        success, response = self.run_test(
            "Admin Registration",
            "POST",
            "auth/register",
            200,
            data=admin_data
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.created_entities['admin_id'] = response.get('admin', {}).get('id')
            print(f"   Token obtained: {self.token[:20]}...")
            return True
        return False

    def test_admin_login(self):
        """Test admin login with existing credentials"""
        # Try to login with the registered admin
        if not self.created_entities['admin_id']:
            print("❌ No admin registered, skipping login test")
            return False
            
        # For this test, we'll use the token from registration
        # In a real scenario, we'd test login separately
        return True

    def test_create_grade(self, grade_name):
        """Create a grade"""
        success, response = self.run_test(
            f"Create Grade: {grade_name}",
            "POST",
            "grades",
            200,
            data={"name": grade_name}
        )
        
        if success and 'id' in response:
            self.created_entities['grade_ids'].append(response['id'])
            return response['id']
        return None

    def test_get_grades(self):
        """Get all grades"""
        success, response = self.run_test(
            "Get Grades",
            "GET",
            "grades",
            200
        )
        return success

    def test_create_class(self, class_name, grade_id):
        """Create a class"""
        success, response = self.run_test(
            f"Create Class: {class_name}",
            "POST",
            "classes",
            200,
            data={"name": class_name, "grade_id": grade_id}
        )
        
        if success and 'id' in response:
            self.created_entities['class_ids'].append(response['id'])
            return response['id']
        return None

    def test_get_classes(self):
        """Get all classes"""
        success, response = self.run_test(
            "Get Classes",
            "GET",
            "classes",
            200
        )
        return success

    def test_create_subject(self, subject_name, color="blue"):
        """Create a subject"""
        success, response = self.run_test(
            f"Create Subject: {subject_name}",
            "POST",
            "subjects",
            200,
            data={"name": subject_name, "color": color}
        )
        
        if success and 'id' in response:
            self.created_entities['subject_ids'].append(response['id'])
            return response['id']
        return None

    def test_get_subjects(self):
        """Get all subjects"""
        success, response = self.run_test(
            "Get Subjects",
            "GET",
            "subjects",
            200
        )
        return success

    def test_create_teacher(self, teacher_name, email, subject_ids):
        """Create a teacher"""
        success, response = self.run_test(
            f"Create Teacher: {teacher_name}",
            "POST",
            "teachers",
            200,
            data={"name": teacher_name, "email": email, "subjects": subject_ids}
        )
        
        if success and 'id' in response:
            self.created_entities['teacher_ids'].append(response['id'])
            return response['id']
        return None

    def test_get_teachers(self):
        """Get all teachers"""
        success, response = self.run_test(
            "Get Teachers",
            "GET",
            "teachers",
            200
        )
        return success

    def test_update_teacher(self, teacher_id, teacher_name, email, subject_ids):
        """Update a teacher"""
        success, response = self.run_test(
            f"Update Teacher: {teacher_name}",
            "PUT",
            f"teachers/{teacher_id}",
            200,
            data={"name": teacher_name, "email": email, "subjects": subject_ids}
        )
        return success

    def test_create_timetable_entry(self, class_id, subject_id, teacher_id, day, period, time_slot):
        """Create a timetable entry"""
        success, response = self.run_test(
            f"Create Timetable Entry: {day} Period {period}",
            "POST",
            "timetable",
            200,
            data={
                "class_id": class_id,
                "subject_id": subject_id,
                "teacher_id": teacher_id,
                "day": day,
                "period": period,
                "time_slot": time_slot
            }
        )
        
        if success and 'id' in response:
            self.created_entities['timetable_entry_ids'].append(response['id'])
            return response['id']
        return None

    def test_conflict_detection(self, class_id, subject_id, teacher_id, day, period, time_slot):
        """Test conflict detection by creating duplicate entry"""
        success, response = self.run_test(
            f"Test Conflict Detection: {day} Period {period}",
            "POST",
            "timetable",
            400,  # Should fail with conflict
            data={
                "class_id": class_id,
                "subject_id": subject_id,
                "teacher_id": teacher_id,
                "day": day,
                "period": period,
                "time_slot": time_slot
            }
        )
        return success

    def test_get_timetable(self):
        """Get all timetable entries"""
        success, response = self.run_test(
            "Get Timetable",
            "GET",
            "timetable",
            200
        )
        return success

    def test_delete_operations(self):
        """Test delete operations"""
        success_count = 0
        
        # Delete timetable entries
        for entry_id in self.created_entities['timetable_entry_ids']:
            success, _ = self.run_test(
                f"Delete Timetable Entry",
                "DELETE",
                f"timetable/{entry_id}",
                200
            )
            if success:
                success_count += 1

        # Delete teachers
        for teacher_id in self.created_entities['teacher_ids']:
            success, _ = self.run_test(
                f"Delete Teacher",
                "DELETE",
                f"teachers/{teacher_id}",
                200
            )
            if success:
                success_count += 1

        # Delete subjects
        for subject_id in self.created_entities['subject_ids']:
            success, _ = self.run_test(
                f"Delete Subject",
                "DELETE",
                f"subjects/{subject_id}",
                200
            )
            if success:
                success_count += 1

        # Delete classes
        for class_id in self.created_entities['class_ids']:
            success, _ = self.run_test(
                f"Delete Class",
                "DELETE",
                f"classes/{class_id}",
                200
            )
            if success:
                success_count += 1

        # Delete grades
        for grade_id in self.created_entities['grade_ids']:
            success, _ = self.run_test(
                f"Delete Grade",
                "DELETE",
                f"grades/{grade_id}",
                200
            )
            if success:
                success_count += 1

        return success_count

def main():
    print("🚀 Starting Timetable API Testing...")
    tester = TimetableAPITester()

    # Test authentication
    if not tester.test_admin_registration():
        print("❌ Admin registration failed, stopping tests")
        return 1

    # Test grades
    grade_id = tester.test_create_grade("Grade 8")
    if not grade_id:
        print("❌ Grade creation failed, stopping tests")
        return 1
    
    tester.test_get_grades()

    # Test classes
    class_id = tester.test_create_class("8A", grade_id)
    if not class_id:
        print("❌ Class creation failed, stopping tests")
        return 1
    
    tester.test_get_classes()

    # Test subjects
    math_subject_id = tester.test_create_subject("Mathematics", "blue")
    english_subject_id = tester.test_create_subject("English", "green")
    if not math_subject_id or not english_subject_id:
        print("❌ Subject creation failed, stopping tests")
        return 1
    
    tester.test_get_subjects()

    # Test teachers
    teacher_id = tester.test_create_teacher(
        "John Doe", 
        "john.doe@naledi.co.za", 
        [math_subject_id, english_subject_id]
    )
    if not teacher_id:
        print("❌ Teacher creation failed, stopping tests")
        return 1
    
    tester.test_get_teachers()
    
    # Test teacher update
    tester.test_update_teacher(
        teacher_id,
        "John Smith",
        "john.smith@naledi.co.za",
        [math_subject_id]
    )

    # Test timetable entries
    entry_id = tester.test_create_timetable_entry(
        class_id, math_subject_id, teacher_id, "Monday", 1, "8:00 - 9:00"
    )
    if not entry_id:
        print("❌ Timetable entry creation failed, stopping tests")
        return 1

    # Test conflict detection
    tester.test_conflict_detection(
        class_id, english_subject_id, teacher_id, "Monday", 1, "8:00 - 9:00"
    )

    tester.test_get_timetable()

    # Test delete operations
    deleted_count = tester.test_delete_operations()

    # Print results
    print(f"\n📊 Test Results:")
    print(f"   Tests run: {tester.tests_run}")
    print(f"   Tests passed: {tester.tests_passed}")
    print(f"   Success rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%")
    print(f"   Entities deleted: {deleted_count}")

    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print("⚠️  Some tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())