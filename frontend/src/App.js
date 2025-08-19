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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./components/ui/table";
import { Switch } from "./components/ui/switch";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./components/ui/accordion";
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
  Euro,
  BarChart3,
  Users,
  Wrench,
  MessageSquare,
  HelpCircle,
  CheckCircle,
  AlertTriangle,
  XCircle,
  FileText,
  Activity,
  TrendingUp,
  Tool
} from "lucide-react";

// Chart.js imports
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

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

// Statistics Dashboard Component
const StatisticsDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStatistics();
  }, []);

  const fetchStatistics = async () => {
    try {
      const response = await axios.get(`${API}/admin/statistics`);
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching statistics:', error);
      toast({
        title: "Erreur",
        description: "Impossible de charger les statistiques",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center p-8">Chargement des statistiques...</div>;
  }

  if (!stats) {
    return <div className="text-center p-8">Erreur lors du chargement des statistiques</div>;
  }

  // Revenue chart data
  const revenueChartData = {
    labels: stats.monthly_revenue.map(item => item.month),
    datasets: [
      {
        label: 'Revenus (€)',
        data: stats.monthly_revenue.map(item => item.revenue),
        backgroundColor: 'rgba(59, 130, 246, 0.5)',
        borderColor: 'rgba(59, 130, 246, 1)',
        borderWidth: 1,
      },
    ],
  };

  // Reservation status chart data
  const reservationChartData = {
    labels: ['En attente', 'Approuvées', 'Rejetées', 'Terminées'],
    datasets: [
      {
        data: [
          stats.reservation_stats.pending || 0,
          stats.reservation_stats.approved || 0,
          stats.reservation_stats.rejected || 0,
          stats.reservation_stats.completed || 0,
        ],
        backgroundColor: [
          '#fbbf24',
          '#10b981',
          '#ef4444',
          '#6b7280',
        ],
      },
    ],
  };

  // Engin status chart data
  const enginChartData = {
    labels: ['Disponibles', 'Loués', 'Maintenance'],
    datasets: [
      {
        data: [
          stats.engin_stats.available || 0,
          stats.engin_stats.rented || 0,
          stats.engin_stats.maintenance || 0,
        ],
        backgroundColor: [
          '#10b981',
          '#ef4444',
          '#f59e0b',
        ],
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
      },
    },
  };

  return (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center">
              <Activity className="h-8 w-8 text-blue-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Engins</p>
                <p className="text-2xl font-bold text-gray-900">{stats.total_engins}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center">
              <Users className="h-8 w-8 text-green-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Clients</p>
                <p className="text-2xl font-bold text-gray-900">{stats.total_users}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center">
              <Calendar className="h-8 w-8 text-purple-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Réservations</p>
                <p className="text-2xl font-bold text-gray-900">{stats.total_reservations}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center">
              <TrendingUp className="h-8 w-8 text-yellow-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Revenus Total</p>
                <p className="text-2xl font-bold text-gray-900">{stats.total_revenue}€</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Revenus par Mois</CardTitle>
          </CardHeader>
          <CardContent>
            <Bar data={revenueChartData} options={chartOptions} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Statut des Réservations</CardTitle>
          </CardHeader>
          <CardContent>
            <Doughnut data={reservationChartData} options={chartOptions} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Statut des Engins</CardTitle>
          </CardHeader>
          <CardContent>
            <Doughnut data={enginChartData} options={chartOptions} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

// User Management Component
const UserManagement = () => {
  const [users, setUsers] = useState([]);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await axios.get(`${API}/admin/users`);
      setUsers(response.data);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const toggleUserActive = async (userId) => {
    try {
      await axios.put(`${API}/admin/users/${userId}/toggle-active`);
      fetchUsers();
      toast({
        title: "Succès",
        description: "Statut utilisateur mis à jour",
      });
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Erreur lors de la mise à jour",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Gestion des Utilisateurs</h2>
      </div>

      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nom</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Rôle</TableHead>
                <TableHead>Téléphone</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>{user.name}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                      {user.role}
                    </Badge>
                  </TableCell>
                  <TableCell>{user.phone || 'N/A'}</TableCell>
                  <TableCell>
                    <Badge variant={user.is_active ? 'default' : 'destructive'}>
                      {user.is_active ? 'Actif' : 'Inactif'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={user.is_active}
                      onCheckedChange={() => toggleUserActive(user.id)}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

// Maintenance Management Component
const MaintenanceManagement = () => {
  const [maintenances, setMaintenances] = useState([]);
  const [engins, setEngins] = useState([]);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [formData, setFormData] = useState({
    engin_id: '',
    type: 'preventive',
    scheduled_date: null,
    description: '',
    technician: '',
    cost: '',
    notes: ''
  });

  useEffect(() => {
    fetchMaintenances();
    fetchEngins();
  }, []);

  const fetchMaintenances = async () => {
    try {
      const response = await axios.get(`${API}/maintenances`);
      setMaintenances(response.data);
    } catch (error) {
      console.error('Error fetching maintenances:', error);
    }
  };

  const fetchEngins = async () => {
    try {
      const response = await axios.get(`${API}/engins`);
      setEngins(response.data);
    } catch (error) {
      console.error('Error fetching engins:', error);
    }
  };

  const handleCreateMaintenance = async () => {
    try {
      await axios.post(`${API}/maintenances`, {
        ...formData,
        scheduled_date: formData.scheduled_date.toISOString(),
        cost: formData.cost ? parseFloat(formData.cost) : null
      });

      toast({
        title: "Maintenance créée",
        description: "La maintenance a été planifiée avec succès",
      });

      setShowCreateDialog(false);
      setFormData({
        engin_id: '',
        type: 'preventive',
        scheduled_date: null,
        description: '',
        technician: '',
        cost: '',
        notes: ''
      });
      fetchMaintenances();
    } catch (error) {
      toast({
        title: "Erreur",
        description: error.response?.data?.detail || "Erreur lors de la création",
        variant: "destructive",
      });
    }
  };

  const completeMaintenance = async (maintenanceId) => {
    try {
      await axios.put(`${API}/maintenances/${maintenanceId}/complete`);
      toast({
        title: "Maintenance terminée",
        description: "La maintenance a été marquée comme terminée",
      });
      fetchMaintenances();
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Erreur lors de la finalisation",
        variant: "destructive",
      });
    }
  };

  const getStatusBadge = (status) => {
    const variants = {
      scheduled: "secondary",
      in_progress: "default",
      completed: "outline",
      cancelled: "destructive"
    };
    
    const labels = {
      scheduled: "Planifiée",
      in_progress: "En cours",
      completed: "Terminée",
      cancelled: "Annulée"
    };

    return <Badge variant={variants[status]}>{labels[status]}</Badge>;
  };

  const getTypeBadge = (type) => {
    const variants = {
      preventive: "default",
      corrective: "secondary",
      emergency: "destructive"
    };
    
    const labels = {
      preventive: "Préventive",
      corrective: "Corrective",
      emergency: "Urgence"
    };

    return <Badge variant={variants[type]}>{labels[type]}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Gestion des Maintenances</h2>
        <Button onClick={() => setShowCreateDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Planifier Maintenance
        </Button>
      </div>

      <div className="space-y-4">
        {maintenances.map((maintenance) => (
          <Card key={maintenance.id}>
            <CardContent className="pt-6">
              <div className="flex justify-between items-start">
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Tool className="h-4 w-4 text-gray-500" />
                    <span className="font-medium">
                      {engins.find(e => e.id === maintenance.engin_id)?.name}
                    </span>
                    {getTypeBadge(maintenance.type)}
                  </div>
                  <p className="text-gray-600">{maintenance.description}</p>
                  <div className="flex items-center space-x-4 text-sm text-gray-500">
                    <span>Planifié: {new Date(maintenance.scheduled_date).toLocaleDateString()}</span>
                    {maintenance.technician && <span>Technicien: {maintenance.technician}</span>}
                    {maintenance.cost && <span>Coût: {maintenance.cost}€</span>}
                  </div>
                  {maintenance.notes && (
                    <p className="text-sm text-gray-600">Notes: {maintenance.notes}</p>
                  )}
                </div>
                <div className="text-right space-y-2">
                  {getStatusBadge(maintenance.status)}
                  {maintenance.status === 'scheduled' && (
                    <div>
                      <Button
                        size="sm"
                        onClick={() => completeMaintenance(maintenance.id)}
                      >
                        Marquer terminée
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {maintenances.length === 0 && (
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-gray-500">Aucune maintenance planifiée</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Create Maintenance Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Planifier une Maintenance</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Engin</label>
              <Select value={formData.engin_id} onValueChange={(value) => setFormData({...formData, engin_id: value})}>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner un engin" />
                </SelectTrigger>
                <SelectContent>
                  {engins.map(engin => (
                    <SelectItem key={engin.id} value={engin.id}>{engin.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium">Type</label>
              <Select value={formData.type} onValueChange={(value) => setFormData({...formData, type: value})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="preventive">Préventive</SelectItem>
                  <SelectItem value="corrective">Corrective</SelectItem>
                  <SelectItem value="emergency">Urgence</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium">Date planifiée</label>
              <Calendar
                mode="single"
                selected={formData.scheduled_date}
                onSelect={(date) => setFormData({...formData, scheduled_date: date})}
                disabled={(date) => date < new Date(new Date().toDateString())}
                className="rounded-md border"
              />
            </div>

            <div>
              <label className="text-sm font-medium">Description</label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                placeholder="Description de la maintenance..."
                required
              />
            </div>

            <div>
              <label className="text-sm font-medium">Technicien</label>
              <Input
                value={formData.technician}
                onChange={(e) => setFormData({...formData, technician: e.target.value})}
                placeholder="Nom du technicien"
              />
            </div>

            <div>
              <label className="text-sm font-medium">Coût estimé (€)</label>
              <Input
                type="number"
                value={formData.cost}
                onChange={(e) => setFormData({...formData, cost: e.target.value})}
                placeholder="0.00"
              />
            </div>

            <div>
              <label className="text-sm font-medium">Notes</label>
              <Textarea
                value={formData.notes}
                onChange={(e) => setFormData({...formData, notes: e.target.value})}
                placeholder="Notes additionnelles..."
              />
            </div>

            <Button onClick={handleCreateMaintenance} className="w-full">
              Planifier la Maintenance
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Support Management Component
const SupportManagement = () => {
  const [tickets, setTickets] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [showCreateFAQ, setShowCreateFAQ] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [response, setResponse] = useState('');
  const [faqData, setFaqData] = useState({
    question: '',
    answer: '',
    category: '',
    order: 0
  });

  useEffect(() => {
    fetchTickets();
    fetchFAQs();
  }, []);

  const fetchTickets = async () => {
    try {
      const response = await axios.get(`${API}/support/tickets`);
      setTickets(response.data);
    } catch (error) {
      console.error('Error fetching tickets:', error);
    }
  };

  const fetchFAQs = async () => {
    try {
      const response = await axios.get(`${API}/support/faq`);
      setFaqs(response.data);
    } catch (error) {
      console.error('Error fetching FAQs:', error);
    }
  };

  const respondToTicket = async () => {
    if (!selectedTicket || !response) return;

    try {
      await axios.put(`${API}/support/tickets/${selectedTicket.id}/respond`, response, {
        headers: { 'Content-Type': 'text/plain' }
      });

      toast({
        title: "Réponse envoyée",
        description: "La réponse a été envoyée au client",
      });

      setSelectedTicket(null);
      setResponse('');
      fetchTickets();
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Erreur lors de l'envoi de la réponse",
        variant: "destructive",
      });
    }
  };

  const createFAQ = async () => {
    try {
      await axios.post(`${API}/support/faq`, faqData);
      toast({
        title: "FAQ créée",
        description: "La FAQ a été ajoutée avec succès",
      });

      setShowCreateFAQ(false);
      setFaqData({ question: '', answer: '', category: '', order: 0 });
      fetchFAQs();
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Erreur lors de la création",
        variant: "destructive",
      });
    }
  };

  const getStatusBadge = (status) => {
    const variants = {
      open: "destructive",
      in_progress: "secondary",
      resolved: "default",
      closed: "outline"
    };
    
    const labels = {
      open: "Ouvert",
      in_progress: "En cours",
      resolved: "Résolu",
      closed: "Fermé"
    };

    return <Badge variant={variants[status]}>{labels[status]}</Badge>;
  };

  const getCategoryBadge = (category) => {
    const variants = {
      technical: "default",
      billing: "secondary",
      general: "outline",
      complaint: "destructive"
    };
    
    const labels = {
      technical: "Technique",
      billing: "Facturation",
      general: "Général",
      complaint: "Réclamation"
    };

    return <Badge variant={variants[category]}>{labels[category]}</Badge>;
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="tickets">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="tickets">Tickets Support</TabsTrigger>
          <TabsTrigger value="faq">FAQ</TabsTrigger>
        </TabsList>

        <TabsContent value="tickets" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-xl font-semibold">Tickets de Support</h3>
          </div>

          <div className="space-y-4">
            {tickets.map((ticket) => (
              <Card key={ticket.id}>
                <CardContent className="pt-6">
                  <div className="flex justify-between items-start">
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <MessageSquare className="h-4 w-4 text-gray-500" />
                        <span className="font-medium">{ticket.subject}</span>
                        {getCategoryBadge(ticket.category)}
                      </div>
                      <p className="text-gray-600">{ticket.description}</p>
                      <div className="text-sm text-gray-500">
                        Créé le {new Date(ticket.created_at).toLocaleDateString()}
                      </div>
                      {ticket.response && (
                        <div className="bg-gray-50 p-3 rounded mt-2">
                          <p className="text-sm font-medium">Réponse:</p>
                          <p className="text-sm">{ticket.response}</p>
                        </div>
                      )}
                    </div>
                    <div className="text-right space-y-2">
                      {getStatusBadge(ticket.status)}
                      {ticket.status === 'open' && (
                        <div>
                          <Button
                            size="sm"
                            onClick={() => setSelectedTicket(ticket)}
                          >
                            Répondre
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}

            {tickets.length === 0 && (
              <Card>
                <CardContent className="pt-6 text-center">
                  <p className="text-gray-500">Aucun ticket de support</p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Response Dialog */}
          <Dialog open={!!selectedTicket} onOpenChange={() => setSelectedTicket(null)}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Répondre au Ticket</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                {selectedTicket && (
                  <div className="bg-gray-50 p-3 rounded">
                    <p className="font-medium">{selectedTicket.subject}</p>
                    <p className="text-sm text-gray-600">{selectedTicket.description}</p>
                  </div>
                )}
                <div>
                  <label className="text-sm font-medium">Votre réponse</label>
                  <Textarea
                    value={response}
                    onChange={(e) => setResponse(e.target.value)}
                    placeholder="Tapez votre réponse..."
                    rows={4}
                  />
                </div>
                <Button onClick={respondToTicket} className="w-full">
                  Envoyer la Réponse
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </TabsContent>

        <TabsContent value="faq" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-xl font-semibold">Gestion FAQ</h3>
            <Button onClick={() => setShowCreateFAQ(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Ajouter FAQ
            </Button>
          </div>

          <Accordion type="single" collapsible className="w-full">
            {faqs.map((faq) => (
              <AccordionItem key={faq.id} value={faq.id}>
                <AccordionTrigger className="text-left">
                  <div className="flex items-center space-x-2">
                    <Badge variant="outline">{faq.category}</Badge>
                    <span>{faq.question}</span>
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <p className="text-gray-600">{faq.answer}</p>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>

          {/* Create FAQ Dialog */}
          <Dialog open={showCreateFAQ} onOpenChange={setShowCreateFAQ}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Ajouter une FAQ</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Question</label>
                  <Input
                    value={faqData.question}
                    onChange={(e) => setFaqData({...faqData, question: e.target.value})}
                    placeholder="Question fréquente..."
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Réponse</label>
                  <Textarea
                    value={faqData.answer}
                    onChange={(e) => setFaqData({...faqData, answer: e.target.value})}
                    placeholder="Réponse détaillée..."
                    rows={4}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Catégorie</label>
                  <Input
                    value={faqData.category}
                    onChange={(e) => setFaqData({...faqData, category: e.target.value})}
                    placeholder="Catégorie (ex: Réservation, Technique...)"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Ordre d'affichage</label>
                  <Input
                    type="number"
                    value={faqData.order}
                    onChange={(e) => setFaqData({...faqData, order: parseInt(e.target.value)})}
                    placeholder="0"
                  />
                </div>
                <Button onClick={createFAQ} className="w-full">
                  Créer la FAQ
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </TabsContent>
      </Tabs>
    </div>
  );
};

// Equipment Catalog Component (updated)
const EquipmentCatalog = () => {
  const [engins, setEngins] = useState([]);
  const [filteredEngins, setFilteredEngins] = useState([]);
  const [filters, setFilters] = useState({
    search: '',
    type: 'all',
    brand: 'all',
    status: 'all'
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

    if (filters.type !== 'all') {
      filtered = filtered.filter(engin => engin.type === filters.type);
    }

    if (filters.brand !== 'all') {
      filtered = filtered.filter(engin => engin.brand === filters.brand);
    }

    if (filters.status !== 'all') {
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

// Reservations Component (updated)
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

  const updateReservationStatus = async (reservationId, status) => {
    try {
      await axios.put(`${API}/reservations/${reservationId}/status?status=${status}`);
      toast({
        title: "Statut mis à jour",
        description: `Réservation ${status === 'approved' ? 'approuvée' : 'rejetée'}`,
      });
      fetchReservations();
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Erreur lors de la mise à jour",
        variant: "destructive",
      });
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
        <h2 className="text-2xl font-bold">
          {user?.role === 'admin' ? 'Toutes les Réservations' : 'Mes Réservations'}
        </h2>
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
                <div className="text-right space-y-2">
                  {getStatusBadge(reservation.status)}
                  {user?.role === 'admin' && reservation.status === 'pending' && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => updateReservationStatus(reservation.id, 'approved')}
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Approuver
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => updateReservationStatus(reservation.id, 'rejected')}
                      >
                        <XCircle className="h-4 w-4 mr-1" />
                        Rejeter
                      </Button>
                    </div>
                  )}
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

// Support Component for Clients
const ClientSupport = () => {
  const [faqs, setFaqs] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [showCreateTicket, setShowCreateTicket] = useState(false);
  const [ticketData, setTicketData] = useState({
    category: 'general',
    subject: '',
    description: ''
  });

  useEffect(() => {
    fetchFAQs();
    fetchTickets();
  }, []);

  const fetchFAQs = async () => {
    try {
      const response = await axios.get(`${API}/support/faq`);
      setFaqs(response.data);
    } catch (error) {
      console.error('Error fetching FAQs:', error);
    }
  };

  const fetchTickets = async () => {
    try {
      const response = await axios.get(`${API}/support/tickets`);
      setTickets(response.data);
    } catch (error) {
      console.error('Error fetching tickets:', error);
    }
  };

  const createTicket = async () => {
    try {
      await axios.post(`${API}/support/tickets`, ticketData);
      toast({
        title: "Ticket créé",
        description: "Votre demande a été envoyée avec succès",
      });

      setShowCreateTicket(false);
      setTicketData({ category: 'general', subject: '', description: '' });
      fetchTickets();
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Erreur lors de la création du ticket",
        variant: "destructive",
      });
    }
  };

  const getStatusBadge = (status) => {
    const variants = {
      open: "destructive",
      in_progress: "secondary",
      resolved: "default",
      closed: "outline"
    };
    
    const labels = {
      open: "Ouvert",
      in_progress: "En cours",
      resolved: "Résolu",
      closed: "Fermé"
    };

    return <Badge variant={variants[status]}>{labels[status]}</Badge>;
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="faq">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="faq">FAQ</TabsTrigger>
          <TabsTrigger value="tickets">Mes Tickets</TabsTrigger>
        </TabsList>

        <TabsContent value="faq" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-xl font-semibold">Questions Fréquentes</h3>
          </div>

          <Accordion type="single" collapsible className="w-full">
            {faqs.map((faq) => (
              <AccordionItem key={faq.id} value={faq.id}>
                <AccordionTrigger className="text-left">
                  <div className="flex items-center space-x-2">
                    <HelpCircle className="h-4 w-4" />
                    <span>{faq.question}</span>
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <p className="text-gray-600">{faq.answer}</p>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </TabsContent>

        <TabsContent value="tickets" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-xl font-semibold">Mes Tickets de Support</h3>
            <Button onClick={() => setShowCreateTicket(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Nouveau Ticket
            </Button>
          </div>

          <div className="space-y-4">
            {tickets.map((ticket) => (
              <Card key={ticket.id}>
                <CardContent className="pt-6">
                  <div className="flex justify-between items-start">
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <MessageSquare className="h-4 w-4 text-gray-500" />
                        <span className="font-medium">{ticket.subject}</span>
                      </div>
                      <p className="text-gray-600">{ticket.description}</p>
                      <div className="text-sm text-gray-500">
                        Créé le {new Date(ticket.created_at).toLocaleDateString()}
                      </div>
                      {ticket.response && (
                        <div className="bg-blue-50 p-3 rounded mt-2">
                          <p className="text-sm font-medium text-blue-800">Réponse du support:</p>
                          <p className="text-sm text-blue-700">{ticket.response}</p>
                        </div>
                      )}
                    </div>
                    <div className="text-right">
                      {getStatusBadge(ticket.status)}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}

            {tickets.length === 0 && (
              <Card>
                <CardContent className="pt-6 text-center">
                  <p className="text-gray-500">Aucun ticket de support</p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Create Ticket Dialog */}
          <Dialog open={showCreateTicket} onOpenChange={setShowCreateTicket}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Créer un Ticket de Support</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Catégorie</label>
                  <Select value={ticketData.category} onValueChange={(value) => setTicketData({...ticketData, category: value})}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="technical">Technique</SelectItem>
                      <SelectItem value="billing">Facturation</SelectItem>
                      <SelectItem value="general">Général</SelectItem>
                      <SelectItem value="complaint">Réclamation</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium">Sujet</label>
                  <Input
                    value={ticketData.subject}
                    onChange={(e) => setTicketData({...ticketData, subject: e.target.value})}
                    placeholder="Résumé de votre demande..."
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Description</label>
                  <Textarea
                    value={ticketData.description}
                    onChange={(e) => setTicketData({...ticketData, description: e.target.value})}
                    placeholder="Décrivez votre problème en détail..."
                    rows={4}
                  />
                </div>
                <Button onClick={createTicket} className="w-full">
                  Créer le Ticket
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </TabsContent>
      </Tabs>
    </div>
  );
};

// Main Dashboard Component (updated)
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

  const adminTabs = [
    { value: "statistics", label: "Tableau de Bord", icon: BarChart3 },
    { value: "catalog", label: "Catalogue", icon: Activity },
    { value: "reservations", label: "Réservations", icon: Calendar },
    { value: "users", label: "Utilisateurs", icon: Users },
    { value: "maintenance", label: "Maintenance", icon: Wrench },
    { value: "support", label: "Support", icon: MessageSquare },
  ];

  const clientTabs = [
    { value: "catalog", label: "Catalogue", icon: Activity },
    { value: "reservations", label: "Mes Réservations", icon: Calendar },
    { value: "support", label: "Support", icon: HelpCircle },
  ];

  const tabs = user?.role === 'admin' ? adminTabs : clientTabs;

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className={`grid w-full ${user?.role === 'admin' ? 'grid-cols-6' : 'grid-cols-3'}`}>
            {tabs.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value} className="flex items-center space-x-2">
                <tab.icon className="h-4 w-4" />
                <span className="hidden sm:inline">{tab.label}</span>
              </TabsTrigger>
            ))}
          </TabsList>
          
          {user?.role === 'admin' && (
            <TabsContent value="statistics" className="space-y-4">
              <StatisticsDashboard />
            </TabsContent>
          )}
          
          <TabsContent value="catalog" className="space-y-4">
            <EquipmentCatalog />
          </TabsContent>
          
          <TabsContent value="reservations" className="space-y-4">
            <MyReservations />
          </TabsContent>

          {user?.role === 'admin' && (
            <>
              <TabsContent value="users" className="space-y-4">
                <UserManagement />
              </TabsContent>

              <TabsContent value="maintenance" className="space-y-4">
                <MaintenanceManagement />
              </TabsContent>

              <TabsContent value="support" className="space-y-4">
                <SupportManagement />
              </TabsContent>
            </>
          )}

          {user?.role === 'client' && (
            <TabsContent value="support" className="space-y-4">
              <ClientSupport />
            </TabsContent>
          )}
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