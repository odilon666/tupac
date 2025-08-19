import { useState, useEffect, createContext, useContext } from "react";
import "./App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import axios from "axios";
import { Button } from "./components/ui/button";
import { Input } from "./components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./components/ui/card";
import { Badge } from "./components/ui/badge";
import { Calendar } from "./components/ui/calendar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "./components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./components/ui/select";
import { Textarea } from "./components/ui/textarea";
import { Toaster } from "./components/ui/toaster";
import { toast } from "./hooks/use-toast";
import { 
  Search, 
  Calendar as CalendarIcon, 
  Filter, 
  Settings, 
  User, 
  LogOut, 
  Plus,
  Eye,
  Clock,
  MapPin,
  Euro
} from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Auth Context
const AuthContext = createContext();
const useAuth = () => useContext(AuthContext);

// Auth Provider
const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      getCurrentUser();
    } else {
      setLoading(false);
    }
  }, [token]);

  const getCurrentUser = async () => {
    try {
      const response = await axios.get(`${API}/auth/me`);
      setUser(response.data);
    } catch (error) {
      localStorage.removeItem('token');
      setToken(null);
      delete axios.defaults.headers.common['Authorization'];
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      const response = await axios.post(`${API}/auth/login`, { email, password });
      const { user: userData, token: userToken } = response.data;
      
      setUser(userData);
      setToken(userToken);
      localStorage.setItem('token', userToken);
      axios.defaults.headers.common['Authorization'] = `Bearer ${userToken}`;
      
      toast({
        title: "Connexion réussie",
        description: `Bienvenue ${userData.name}!`,
      });
      
      return userData;
    } catch (error) {
      throw new Error(error.response?.data?.detail || "Erreur de connexion");
    }
  };

  const register = async (userData) => {
    try {
      const response = await axios.post(`${API}/auth/register`, userData);
      const { user: newUser, token: userToken } = response.data;
      
      setUser(newUser);
      setToken(userToken);
      localStorage.setItem('token', userToken);
      axios.defaults.headers.common['Authorization'] = `Bearer ${userToken}`;
      
      toast({
        title: "Inscription réussie",
        description: `Bienvenue ${newUser.name}!`,
      });
      
      return newUser;
    } catch (error) {
      throw new Error(error.response?.data?.detail || "Erreur d'inscription");
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    toast({
      title: "Déconnexion",
      description: "À bientôt!",
    });
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

// Login/Register Component
const AuthPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    phone: '',
    address: ''
  });
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        await login(formData.email, formData.password);
      } else {
        await register(formData);
      }
    } catch (error) {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-gray-800">
            {isLogin ? 'Connexion' : 'Inscription'}
          </CardTitle>
          <CardDescription>
            {isLogin ? 'Connectez-vous à votre compte' : 'Créez votre compte'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <>
                <Input
                  type="text"
                  placeholder="Nom complet"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  required
                />
                <Input
                  type="tel"
                  placeholder="Téléphone"
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                />
                <Input
                  type="text"
                  placeholder="Adresse"
                  value={formData.address}
                  onChange={(e) => setFormData({...formData, address: e.target.value})}
                />
              </>
            )}
            <Input
              type="email"
              placeholder="Email"
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
              required
            />
            <Input
              type="password"
              placeholder="Mot de passe"
              value={formData.password}
              onChange={(e) => setFormData({...formData, password: e.target.value})}
              required
            />
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Chargement...' : (isLogin ? 'Se connecter' : 'S\'inscrire')}
            </Button>
          </form>
          
          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => setIsLogin(!isLogin)}
              className="text-blue-600 hover:underline"
            >
              {isLogin ? 'Pas de compte ? S\'inscrire' : 'Déjà un compte ? Se connecter'}
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// Header Component
const Header = () => {
  const { user, logout } = useAuth();

  return (
    <header className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <h1 className="text-xl font-bold text-gray-900">EquipBooker</h1>
          </div>
          
          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-600">
              {user?.name} ({user?.role})
            </span>
            <Button variant="outline" size="sm" onClick={logout}>
              <LogOut className="h-4 w-4 mr-2" />
              Déconnexion
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
};

// Equipment Catalog Component
const EquipmentCatalog = () => {
  const [engins, setEngins] = useState([]);
  const [filteredEngins, setFilteredEngins] = useState([]);
  const [filters, setFilters] = useState({
    search: '',
    type: '',
    brand: '',
    status: ''
  });
  const [selectedEngin, setSelectedEngin] = useState(null);
  const [showReservationDialog, setShowReservationDialog] = useState(false);
  const [reservationData, setReservationData] = useState({
    start_date: null,
    end_date: null,
    notes: ''
  });

  useEffect(() => {
    fetchEngins();
  }, []);

  useEffect(() => {
    filterEngins();
  }, [engins, filters]);

  const fetchEngins = async () => {
    try {
      const response = await axios.get(`${API}/engins`);
      setEngins(response.data);
    } catch (error) {
      console.error('Error fetching engins:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les engins",
        variant: "destructive",
      });
    }
  };

  const filterEngins = () => {
    let filtered = engins;

    if (filters.search) {
      filtered = filtered.filter(engin =>
        engin.name.toLowerCase().includes(filters.search.toLowerCase()) ||
        engin.description.toLowerCase().includes(filters.search.toLowerCase())
      );
    }

    if (filters.type && filters.type !== 'all') {
      filtered = filtered.filter(engin => engin.type === filters.type);
    }

    if (filters.brand && filters.brand !== 'all') {
      filtered = filtered.filter(engin => engin.brand === filters.brand);
    }

    if (filters.status && filters.status !== 'all') {
      filtered = filtered.filter(engin => engin.status === filters.status);
    }

    setFilteredEngins(filtered);
  };

  const getUniqueValues = (field) => {
    return [...new Set(engins.map(engin => engin[field]))];
  };

  const handleReservation = async () => {
    if (!reservationData.start_date || !reservationData.end_date) {
      toast({
        title: "Erreur",
        description: "Veuillez sélectionner les dates de réservation",
        variant: "destructive",
      });
      return;
    }

    try {
      await axios.post(`${API}/reservations`, {
        engin_id: selectedEngin.id,
        start_date: reservationData.start_date.toISOString(),
        end_date: reservationData.end_date.toISOString(),
        notes: reservationData.notes
      });

      toast({
        title: "Réservation créée",
        description: "Votre demande de réservation a été envoyée",
      });

      setShowReservationDialog(false);
      setReservationData({ start_date: null, end_date: null, notes: '' });
      fetchEngins();
    } catch (error) {
      toast({
        title: "Erreur",
        description: error.response?.data?.detail || "Erreur lors de la réservation",
        variant: "destructive",
      });
    }
  };

  const getStatusBadge = (status) => {
    const variants = {
      available: "default",
      rented: "destructive",
      maintenance: "secondary"
    };
    
    const labels = {
      available: "Disponible",
      rented: "Loué",
      maintenance: "Maintenance"
    };

    return <Badge variant={variants[status]}>{labels[status]}</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="h-5 w-5 mr-2" />
            Filtres
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Rechercher..."
                value={filters.search}
                onChange={(e) => setFilters({...filters, search: e.target.value})}
                className="pl-10"
              />
            </div>
            
            <Select value={filters.type} onValueChange={(value) => setFilters({...filters, type: value})}>
              <SelectTrigger>
                <SelectValue placeholder="Type d'engin" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les types</SelectItem>
                {getUniqueValues('type').map(type => (
                  <SelectItem key={type} value={type}>{type}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filters.brand} onValueChange={(value) => setFilters({...filters, brand: value})}>
              <SelectTrigger>
                <SelectValue placeholder="Marque" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes les marques</SelectItem>
                {getUniqueValues('brand').map(brand => (
                  <SelectItem key={brand} value={brand}>{brand}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filters.status} onValueChange={(value) => setFilters({...filters, status: value})}>
              <SelectTrigger>
                <SelectValue placeholder="Statut" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les statuts</SelectItem>
                <SelectItem value="available">Disponible</SelectItem>
                <SelectItem value="rented">Loué</SelectItem>
                <SelectItem value="maintenance">Maintenance</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Equipment Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredEngins.map((engin) => (
          <Card key={engin.id} className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex justify-between items-start">
                <CardTitle className="text-lg">{engin.name}</CardTitle>
                {getStatusBadge(engin.status)}
              </div>
              <CardDescription>{engin.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center text-sm text-gray-600">
                  <span className="font-medium">Type:</span> {engin.type}
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <span className="font-medium">Marque:</span> {engin.brand} {engin.model}
                </div>
                {engin.location && (
                  <div className="flex items-center text-sm text-gray-600">
                    <MapPin className="h-4 w-4 mr-1" />
                    {engin.location}
                  </div>
                )}
                <div className="flex items-center text-lg font-bold text-green-600">
                  <Euro className="h-4 w-4 mr-1" />
                  {engin.daily_rate}/jour
                </div>
              </div>
              
              <div className="flex gap-2 mt-4">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm" onClick={() => setSelectedEngin(engin)}>
                      <Eye className="h-4 w-4 mr-2" />
                      Détails
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>{engin.name}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <p>{engin.description}</p>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <span className="font-medium">Type:</span> {engin.type}
                        </div>
                        <div>
                          <span className="font-medium">Marque:</span> {engin.brand}
                        </div>
                        <div>
                          <span className="font-medium">Modèle:</span> {engin.model}
                        </div>
                        <div>
                          <span className="font-medium">Tarif:</span> {engin.daily_rate}€/jour
                        </div>
                        {engin.location && (
                          <div>
                            <span className="font-medium">Localisation:</span> {engin.location}
                          </div>
                        )}
                        <div>
                          <span className="font-medium">Statut:</span> {getStatusBadge(engin.status)}
                        </div>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>

                {engin.status === 'available' && (
                  <Button 
                    size="sm" 
                    onClick={() => {
                      setSelectedEngin(engin);
                      setShowReservationDialog(true);
                    }}
                  >
                    <CalendarIcon className="h-4 w-4 mr-2" />
                    Réserver
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Reservation Dialog */}
      <Dialog open={showReservationDialog} onOpenChange={setShowReservationDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Réserver {selectedEngin?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Date de début</label>
              <Calendar
                mode="single"
                selected={reservationData.start_date}
                onSelect={(date) => setReservationData({...reservationData, start_date: date})}
                disabled={(date) => date < new Date(new Date().toDateString())}
                className="rounded-md border"
              />
            </div>
            
            <div>
              <label className="text-sm font-medium">Date de fin</label>
              <Calendar
                mode="single"
                selected={reservationData.end_date}
                onSelect={(date) => setReservationData({...reservationData, end_date: date})}
                disabled={(date) => date <= reservationData.start_date || date < new Date(new Date().toDateString())}
                className="rounded-md border"
              />
            </div>

            <div>
              <label className="text-sm font-medium">Notes (optionnel)</label>
              <Textarea
                value={reservationData.notes}
                onChange={(e) => setReservationData({...reservationData, notes: e.target.value})}
                placeholder="Informations supplémentaires..."
              />
            </div>

            {reservationData.start_date && reservationData.end_date && selectedEngin && (
              <div className="bg-gray-50 p-3 rounded">
                <div className="text-sm">
                  <div>Durée: {Math.ceil((reservationData.end_date - reservationData.start_date) / (1000 * 60 * 60 * 24))} jour(s)</div>
                  <div className="font-bold">
                    Coût total: {Math.ceil((reservationData.end_date - reservationData.start_date) / (1000 * 60 * 60 * 24)) * selectedEngin.daily_rate}€
                  </div>
                </div>
              </div>
            )}

            <Button onClick={handleReservation} className="w-full">
              Confirmer la réservation
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Reservations Component
const MyReservations = () => {
  const [reservations, setReservations] = useState([]);
  const { user } = useAuth();

  useEffect(() => {
    fetchReservations();
  }, []);

  const fetchReservations = async () => {
    try {
      const response = await axios.get(`${API}/reservations`);
      setReservations(response.data);
    } catch (error) {
      console.error('Error fetching reservations:', error);
    }
  };

  const getStatusBadge = (status) => {
    const variants = {
      pending: "secondary",
      approved: "default",
      rejected: "destructive",
      completed: "outline"
    };
    
    const labels = {
      pending: "En attente",
      approved: "Approuvée",
      rejected: "Rejetée",
      completed: "Terminée"
    };

    return <Badge variant={variants[status]}>{labels[status]}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Mes Réservations</h2>
      </div>

      <div className="space-y-4">
        {reservations.map((reservation) => (
          <Card key={reservation.id}>
            <CardContent className="pt-6">
              <div className="flex justify-between items-start">
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Clock className="h-4 w-4 text-gray-500" />
                    <span className="text-sm text-gray-600">
                      {new Date(reservation.start_date).toLocaleDateString()} - {new Date(reservation.end_date).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="text-lg font-medium">Réservation #{reservation.id.slice(0, 8)}</div>
                  <div className="text-sm text-gray-600">
                    Créée le {new Date(reservation.created_at).toLocaleDateString()}
                  </div>
                  {reservation.notes && (
                    <div className="text-sm text-gray-600">
                      <span className="font-medium">Notes:</span> {reservation.notes}
                    </div>
                  )}
                  <div className="text-lg font-bold text-green-600">
                    {reservation.total_cost}€
                  </div>
                </div>
                <div className="text-right">
                  {getStatusBadge(reservation.status)}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {reservations.length === 0 && (
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-gray-500">Aucune réservation trouvée</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

// Main Dashboard Component
const Dashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("catalog");

  // Initialize sample data on first load
  useEffect(() => {
    const initData = async () => {
      try {
        await axios.post(`${API}/init-data`);
      } catch (error) {
        console.error('Error initializing data:', error);
      }
    };
    initData();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="catalog">Catalogue</TabsTrigger>
            <TabsTrigger value="reservations">Mes Réservations</TabsTrigger>
          </TabsList>
          
          <TabsContent value="catalog" className="space-y-4">
            <EquipmentCatalog />
          </TabsContent>
          
          <TabsContent value="reservations" className="space-y-4">
            <MyReservations />
          </TabsContent>
        </Tabs>
      </main>
      
      <Toaster />
    </div>
  );
};

// Main App Component
const App = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AuthWrapper />
      </BrowserRouter>
    </AuthProvider>
  );
};

// Auth Wrapper Component
const AuthWrapper = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
          <p className="mt-4 text-gray-600">Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/auth" element={!user ? <AuthPage /> : <Navigate to="/" />} />
      <Route path="/" element={user ? <Dashboard /> : <Navigate to="/auth" />} />
      <Route path="*" element={<Navigate to={user ? "/" : "/auth"} />} />
    </Routes>
  );
};

export default App;