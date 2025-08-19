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

    # ===== PHASE 2 TESTS =====
    
    def test_maintenance_management(self):
        """Test maintenance management APIs (Phase 2)"""
        if not self.admin_token:
            print("❌ No admin token available for maintenance tests")
            return False
        
        if not self.engin_id:
            print("❌ No engin ID available for maintenance tests")
            return False
        
        # Test CREATE maintenance
        maintenance_data = {
            "engin_id": self.engin_id,
            "type": "preventive",
            "scheduled_date": (datetime.now() + timedelta(days=1)).isoformat(),
            "description": "Test maintenance - routine check",
            "technician": "Test Technician",
            "cost": 150.0,
            "notes": "Automated test maintenance"
        }
        
        success1, response = self.run_test(
            "Create Maintenance",
            "POST",
            "maintenances",
            200,
            data=maintenance_data,
            use_admin=True
        )
        
        maintenance_id = None
        if success1 and 'id' in response:
            maintenance_id = response['id']
        
        # Test GET maintenances
        success2, response = self.run_test(
            "Get All Maintenances",
            "GET",
            "maintenances",
            200,
            use_admin=True
        )
        
        # Test COMPLETE maintenance
        success3 = True
        if maintenance_id:
            success3, _ = self.run_test(
                "Complete Maintenance",
                "PUT",
                f"maintenances/{maintenance_id}/complete",
                200,
                use_admin=True
            )
        
        return success1 and success2 and success3

    def test_support_system(self):
        """Test support system APIs (Phase 2)"""
        # Test GET FAQ (public)
        success1, response = self.run_test(
            "Get FAQ (Public)",
            "GET",
            "support/faq",
            200
        )
        
        # Test CREATE FAQ (admin only)
        if not self.admin_token:
            print("❌ No admin token available for FAQ creation")
            return False
        
        faq_data = {
            "question": "Test FAQ - How to use the API?",
            "answer": "This is a test FAQ answer created by automated testing.",
            "category": "API Testing",
            "order": 99
        }
        
        success2, response = self.run_test(
            "Create FAQ (Admin)",
            "POST",
            "support/faq",
            200,
            data=faq_data,
            use_admin=True
        )
        
        # Test CREATE support ticket (client)
        ticket_data = {
            "category": "technical",
            "subject": "Test Support Ticket",
            "description": "This is a test support ticket created by automated testing."
        }
        
        success3, response = self.run_test(
            "Create Support Ticket",
            "POST",
            "support/tickets",
            200,
            data=ticket_data
        )
        
        ticket_id = None
        if success3 and 'id' in response:
            ticket_id = response['id']
        
        # Test GET support tickets (admin view)
        success4, response = self.run_test(
            "Get Support Tickets (Admin)",
            "GET",
            "support/tickets",
            200,
            use_admin=True
        )
        
        # Test RESPOND to ticket (admin)
        success5 = True
        if ticket_id and self.admin_token:
            # Special handling for text/plain response
            url = f"{self.base_url}/support/tickets/{ticket_id}/respond"
            headers = {
                'Authorization': f'Bearer {self.admin_token}',
                'Content-Type': 'text/plain'
            }
            response_text = "Thank you for your ticket. This is an automated test response."
            
            try:
                response = requests.put(url, data=response_text, headers=headers)
                success5 = response.status_code == 200
                print(f"\n🔍 Testing Respond to Support Ticket...")
                print(f"   URL: {url}")
                if success5:
                    print(f"✅ Passed - Status: {response.status_code}")
                    self.tests_passed += 1
                else:
                    print(f"❌ Failed - Expected 200, got {response.status_code}")
                self.tests_run += 1
            except Exception as e:
                print(f"❌ Failed - Error: {str(e)}")
                success5 = False
                self.tests_run += 1
        
        return success1 and success2 and success3 and success4 and success5

    def test_statistics_api(self):
        """Test statistics and reports API (Phase 2)"""
        if not self.admin_token:
            print("❌ No admin token available for statistics test")
            return False
        
        success, response = self.run_test(
            "Get Admin Statistics",
            "GET",
            "admin/statistics",
            200,
            use_admin=True
        )
        
        if success and response:
            required_fields = ['total_engins', 'total_users', 'total_reservations', 'total_revenue', 
                             'reservation_stats', 'engin_stats', 'monthly_revenue']
            missing_fields = [field for field in required_fields if field not in response]
            
            if missing_fields:
                print(f"   ⚠️  Missing fields in statistics: {missing_fields}")
                return False
            else:
                print(f"   ✅ All required statistics fields present")
                print(f"   📊 Engins: {response.get('total_engins', 0)}, Users: {response.get('total_users', 0)}")
                print(f"   💰 Revenue: {response.get('total_revenue', 0)}€")
        
        return success

    def test_user_management_api(self):
        """Test user management APIs (Phase 2)"""
        if not self.admin_token:
            print("❌ No admin token available for user management test")
            return False
        
        # Test GET all users
        success1, response = self.run_test(
            "Get All Users (Admin)",
            "GET",
            "admin/users",
            200,
            use_admin=True
        )
        
        # Test toggle user active status
        success2 = True
        if success1 and response and len(response) > 0:
            # Find a non-admin user to toggle
            client_user = None
            for user in response:
                if user.get('role') != 'admin':
                    client_user = user
                    break
            
            if client_user:
                user_id = client_user['id']
                success2, _ = self.run_test(
                    "Toggle User Active Status",
                    "PUT",
                    f"admin/users/{user_id}/toggle-active",
                    200,
                    use_admin=True
                )
                
                # Toggle back to original state
                if success2:
                    success3, _ = self.run_test(
                        "Toggle User Back to Original",
                        "PUT",
                        f"admin/users/{user_id}/toggle-active",
                        200,
                        use_admin=True
                    )
                    success2 = success2 and success3
            else:
                print("   ⚠️  No client users found to test toggle functionality")
        
        return success1 and success2

def main():
    print("🚀 Starting EquipBooker API Tests (Phase 1 + Phase 2)")
    print("=" * 60)
    
    tester = EquipBookerAPITester()
    
    # Test sequence - Phase 1 + Phase 2
    test_sequence = [
        # Phase 1 Tests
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
        
        # Phase 2 Tests
        ("🔧 Maintenance Management", tester.test_maintenance_management),
        ("🎧 Support System", tester.test_support_system),
        ("📈 Statistics API", tester.test_statistics_api),
        ("👥 User Management", tester.test_user_management_api),
    ]
    
    print(f"\n📋 Running {len(test_sequence)} test categories...")
    print("   Phase 1: Basic functionality")
    print("   Phase 2: Advanced features (Maintenance, Support, Statistics, User Management)")
    
    phase2_start = 12  # Index where Phase 2 tests start
    
    for i, (test_name, test_func) in enumerate(test_sequence):
        if i == phase2_start:
            print(f"\n{'🚀 PHASE 2 TESTING STARTS':=^60}")
        
        print(f"\n{'='*20} {test_name} {'='*20}")
        try:
            test_func()
        except Exception as e:
            print(f"❌ Test category '{test_name}' failed with exception: {str(e)}")
    
    # Print final results
    print(f"\n{'='*60}")
    print(f"📊 FINAL RESULTS")
    print(f"{'='*60}")
    print(f"Tests passed: {tester.tests_passed}/{tester.tests_run}")
    print(f"Success rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%")
    
    # Calculate Phase 2 specific results
    phase2_tests = tester.tests_run - phase2_start if tester.tests_run > phase2_start else 0
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed! Both Phase 1 and Phase 2 APIs are working correctly.")
        return 0
    else:
        failed = tester.tests_run - tester.tests_passed
        print(f"⚠️  {failed} test(s) failed")
        if phase2_tests > 0:
            print(f"   Phase 2 features tested: Maintenance, Support, Statistics, User Management")
        return 1

if __name__ == "__main__":
    sys.exit(main())