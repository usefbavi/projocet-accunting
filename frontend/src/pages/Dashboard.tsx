import { useEffect, useState } from 'react';
import api from '../utils/api';
import { 
  Wallet, 
  TrendingUp, 
  TrendingDown, 
  DollarSign,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface DashboardData {
  bankBalance: number;
  cashBalance: number;
  revenue: number;
  expense: number;
  profit: number;
  period?: {
    name: string;
    startDate: string;
    endDate: string;
  };
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await api.get('/dashboard');
      setData(response.data.data);
    } catch (error) {
      console.error('Error fetching dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-white/60">در حال بارگذاری...</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-white/60">داده‌ای یافت نشد</div>
      </div>
    );
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('fa-IR').format(value);
  };

  const chartData = [
    { name: 'درآمد', value: data.revenue },
    { name: 'هزینه', value: data.expense },
    { name: 'سود', value: data.profit },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">داشبورد</h1>
        {data.period && (
          <p className="text-white/60">
            دوره مالی: {data.period.name}
          </p>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="glass-card-hover p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-blue-500/20 rounded-lg">
              <Wallet className="text-blue-400" size={24} />
            </div>
            <ArrowUpRight className="text-green-400" size={20} />
          </div>
          <h3 className="text-white/60 text-sm mb-1">مانده بانک</h3>
          <p className="text-2xl font-bold">{formatCurrency(data.bankBalance)} ریال</p>
        </div>

        <div className="glass-card-hover p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-green-500/20 rounded-lg">
              <DollarSign className="text-green-400" size={24} />
            </div>
            <ArrowUpRight className="text-green-400" size={20} />
          </div>
          <h3 className="text-white/60 text-sm mb-1">مانده صندوق</h3>
          <p className="text-2xl font-bold">{formatCurrency(data.cashBalance)} ریال</p>
        </div>

        <div className="glass-card-hover p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-purple-500/20 rounded-lg">
              <TrendingUp className="text-purple-400" size={24} />
            </div>
            <ArrowUpRight className="text-green-400" size={20} />
          </div>
          <h3 className="text-white/60 text-sm mb-1">درآمد</h3>
          <p className="text-2xl font-bold">{formatCurrency(data.revenue)} ریال</p>
        </div>

        <div className="glass-card-hover p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-red-500/20 rounded-lg">
              <TrendingDown className="text-red-400" size={24} />
            </div>
            <ArrowDownRight className="text-red-400" size={20} />
          </div>
          <h3 className="text-white/60 text-sm mb-1">هزینه</h3>
          <p className="text-2xl font-bold">{formatCurrency(data.expense)} ریال</p>
        </div>
      </div>

      {/* Profit Card */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-white/60 text-sm mb-2">سود / زیان خالص</h3>
            <p className={`text-4xl font-bold ${data.profit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {formatCurrency(Math.abs(data.profit))} ریال
            </p>
          </div>
          {data.profit >= 0 ? (
            <TrendingUp className="text-green-400" size={48} />
          ) : (
            <TrendingDown className="text-red-400" size={48} />
          )}
        </div>
      </div>

      {/* Chart */}
      <div className="glass-card p-6">
        <h3 className="text-xl font-bold mb-4">نمودار مالی</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
            <XAxis dataKey="name" stroke="rgba(255,255,255,0.6)" />
            <YAxis stroke="rgba(255,255,255,0.6)" />
            <Tooltip
              contentStyle={{
                backgroundColor: 'rgba(0,0,0,0.8)',
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: '8px',
              }}
            />
            <Line
              type="monotone"
              dataKey="value"
              stroke="#0ea5e9"
              strokeWidth={2}
              dot={{ fill: '#0ea5e9', r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
