import requests
import sys
import json
from datetime import datetime, timedelta

class EquipBookerAPITester:
    def __init__(self, base_url="https://equipbooker.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.admin_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.user_id = None
        self.admin_id = None
        self.engin_id = None
        self.reservation_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, use_admin=False):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        # Use admin token if specified and available
        if use_admin and self.admin_token:
            headers['Authorization'] = f'Bearer {self.admin_token}'
        elif self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    if isinstance(response_data, dict) and len(str(response_data)) < 500:
                        print(f"   Response: {response_data}")
                    return True, response_data
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Error: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_init_data(self):
        """Initialize sample data"""
        success, response = self.run_test(
            "Initialize Sample Data",
            "POST",
            "init-data",
            200
        )
        return success

    def test_admin_login(self):
        """Test admin login"""
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"email": "admin@equipbooker.com", "password": "admin123"}
        )
        if success and 'token' in response:
            self.admin_token = response['token']
            self.admin_id = response['user']['id']
            print(f"   Admin ID: {self.admin_id}")
            return True
        return False

    def test_register_client(self):
        """Test client registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        test_user_data = {
            "email": f"client{timestamp}@test.com",
            "password": "TestPass123!",
            "name": f"Client Test {timestamp}",
            "phone": "+33123456789",
            "address": "123 Test Street, Paris"
        }
        
        success, response = self.run_test(
            "Client Registration",
            "POST",
            "auth/register",
            200,
            data=test_user_data
        )
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            print(f"   Client ID: {self.user_id}")
            return True
        return False

    def test_client_login(self):
        """Test client login with registered user"""
        timestamp = datetime.now().strftime('%H%M%S')
        success, response = self.run_test(
            "Client Login",
            "POST",
            "auth/login",
            200,
            data={"email": f"client{timestamp}@test.com", "password": "TestPass123!"}
        )
        if success and 'token' in response:
            self.token = response['token']
            return True
        return False

    def test_get_current_user(self):
        """Test get current user info"""
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )
        return success

    def test_get_engins(self):
        """Test get all engins"""
        success, response = self.run_test(
            "Get All Engins",
            "GET",
            "engins",
            200
        )
        if success and response and len(response) > 0:
            self.engin_id = response[0]['id']
            print(f"   Found {len(response)} engins")
            print(f"   First engin ID: {self.engin_id}")
            return True
        return success

    def test_get_engins_with_filters(self):
        """Test get engins with filters"""
        # Test search filter
        success1, _ = self.run_test(
            "Get Engins with Search Filter",
            "GET",
            "engins?search=Caterpillar",
            200
        )
        
        # Test type filter
        success2, _ = self.run_test(
            "Get Engins with Type Filter",
            "GET",
            "engins?type=pelleteuse",
            200
        )
        
        # Test brand filter
        success3, _ = self.run_test(
            "Get Engins with Brand Filter",
            "GET",
            "engins?brand=Caterpillar",
            200
        )
        
        # Test status filter
        success4, _ = self.run_test(
            "Get Engins with Status Filter",
            "GET",
            "engins?status=available",
            200
        )
        
        return success1 and success2 and success3 and success4

    def test_get_single_engin(self):
        """Test get single engin by ID"""
        if not self.engin_id:
            print("❌ No engin ID available for testing")
            return False
            
        success, response = self.run_test(
            "Get Single Engin",
            "GET",
            f"engins/{self.engin_id}",
            200
        )
        return success

    def test_create_reservation(self):
        """Test create reservation"""
        if not self.engin_id:
            print("❌ No engin ID available for reservation")
            return False
            
        start_date = datetime.now() + timedelta(days=1)
        end_date = start_date + timedelta(days=3)
        
        reservation_data = {
            "engin_id": self.engin_id,
            "start_date": start_date.isoformat(),
            "end_date": end_date.isoformat(),
            "notes": "Test reservation from API test"
        }
        
        success, response = self.run_test(
            "Create Reservation",
            "POST",
            "reservations",
            200,
            data=reservation_data
        )
        if success and 'id' in response:
            self.reservation_id = response['id']
            print(f"   Reservation ID: {self.reservation_id}")
            return True
        return False

    def test_get_reservations(self):
        """Test get reservations"""
        success, response = self.run_test(
            "Get Reservations",
            "GET",
            "reservations",
            200
        )
        if success and response:
            print(f"   Found {len(response)} reservations")
        return success

    def test_admin_create_engin(self):
        """Test admin create new engin"""
        new_engin_data = {
            "name": "Test Bulldozer CAT D6",
            "description": "Bulldozer de test pour les tests API",
            "type": "bulldozer",
            "brand": "Caterpillar",
            "model": "D6",
            "daily_rate": 400.0,
            "location": "Test Location"
        }
        
        success, response = self.run_test(
            "Admin Create Engin",
            "POST",
            "engins",
            200,
            data=new_engin_data,
            use_admin=True
        )
        return success

    def test_admin_update_reservation_status(self):
        """Test admin update reservation status"""
        if not self.reservation_id:
            print("❌ No reservation ID available for status update")
            return False
            
        success, response = self.run_test(
            "Admin Update Reservation Status",
            "PUT",
            f"reservations/{self.reservation_id}/status?status=approved",
            200,
            use_admin=True
        )
        return success

    def test_unauthorized_access(self):
        """Test unauthorized access to protected endpoints"""
        # Temporarily remove token
        temp_token = self.token
        self.token = None
        
        success, _ = self.run_test(
            "Unauthorized Access Test",
            "GET",
            "auth/me",
            401
        )
        
        # Restore token
        self.token = temp_token
        return success

def main():
    print("🚀 Starting EquipBooker API Tests")
    print("=" * 50)
    
    tester = EquipBookerAPITester()
    
    # Test sequence
    test_sequence = [
        ("Initialize Data", tester.test_init_data),
        ("Admin Login", tester.test_admin_login),
        ("Client Registration", tester.test_register_client),
        ("Get Current User", tester.test_get_current_user),
        ("Get All Engins", tester.test_get_engins),
        ("Get Engins with Filters", tester.test_get_engins_with_filters),
        ("Get Single Engin", tester.test_get_single_engin),
        ("Create Reservation", tester.test_create_reservation),
        ("Get Reservations", tester.test_get_reservations),
        ("Admin Create Engin", tester.test_admin_create_engin),
        ("Admin Update Reservation", tester.test_admin_update_reservation_status),
        ("Unauthorized Access", tester.test_unauthorized_access),
    ]
    
    print(f"\n📋 Running {len(test_sequence)} test categories...")
    
    for test_name, test_func in test_sequence:
        print(f"\n{'='*20} {test_name} {'='*20}")
        try:
            test_func()
        except Exception as e:
            print(f"❌ Test category '{test_name}' failed with exception: {str(e)}")
    
    # Print final results
    print(f"\n{'='*50}")
    print(f"📊 FINAL RESULTS")
    print(f"{'='*50}")
    print(f"Tests passed: {tester.tests_passed}/{tester.tests_run}")
    print(f"Success rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print(f"⚠️  {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())