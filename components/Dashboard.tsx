import React, { useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { Ingredient, Recipe, Sale } from '../types';
import { analyzeProfitability, suggestNewFlavor } from '../services/geminiService';
import { Sparkles, TrendingUp, DollarSign, Award, Lightbulb, Filter, Table as TableIcon, PieChart as PieChartIcon } from 'lucide-react';

interface DashboardProps {
  sales: Sale[];
  recipes: Recipe[];
  ingredients: Ingredient[];
}

type TimeFilter = 'today' | 'month' | 'all';

export const Dashboard: React.FC<DashboardProps> = ({ sales, recipes, ingredients }) => {
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [flavorIdea, setFlavorIdea] = useState<{name: string, description: string} | null>(null);
  const [loadingAI, setLoadingAI] = useState(false);
  const [filter, setFilter] = useState<TimeFilter>('month');

  // Filter Logic
  const filteredSales = useMemo(() => {
    const now = new Date();
    return sales.filter(sale => {
      const saleDate = new Date(sale.date);
      // Correct timezone issues by just comparing date parts for "today"
      const isSameDay = 
        saleDate.getDate() === now.getDate() &&
        saleDate.getMonth() === now.getMonth() &&
        saleDate.getFullYear() === now.getFullYear();

      if (filter === 'today') return isSameDay;
      if (filter === 'month') return saleDate.getMonth() === now.getMonth() && saleDate.getFullYear() === now.getFullYear();
      return true;
    });
  }, [sales, filter]);

  // 1. Total Revenue (Filtered)
  const totalRevenue = useMemo(() => filteredSales.reduce((acc, curr) => acc + curr.totalValue, 0), [filteredSales]);

  // 2. Sales by Recipe (Filtered for Charts)
  const salesByRecipe = useMemo(() => {
    const data: Record<string, number> = {};
    filteredSales.forEach(sale => {
      const name = recipes.find(r => r.id === sale.recipeId)?.name || 'Desconhecido';
      data[name] = (data[name] || 0) + sale.quantity;
    });
    return Object.entries(data)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [filteredSales, recipes]);

  // 3. Profit Estimation (Filtered)
  const estimatedProfit = useMemo(() => {
    let totalCost = 0;
    filteredSales.forEach(sale => {
      const recipe = recipes.find(r => r.id === sale.recipeId);
      if (recipe) {
        const batchCost = recipe.items.reduce((acc, item) => {
          const ing = ingredients.find(i => i.id === item.ingredientId);
          if (!ing || ing.quantity === 0) return acc;
          return acc + ((ing.price / ing.quantity) * item.quantityUsed);
        }, 0);
        const unitCost = batchCost / (recipe.yields || 1);
        totalCost += unitCost * sale.quantity;
      }
    });
    return totalRevenue - totalCost;
  }, [filteredSales, recipes, ingredients, totalRevenue]);

  // 4. Detailed Breakdown for Table
  const tableData = useMemo(() => {
     return salesByRecipe.map(item => {
        const recipe = recipes.find(r => r.name === item.name);
        if (!recipe) return { ...item, revenue: 0, profit: 0 };
        
        const salesForRecipe = filteredSales.filter(s => s.recipeId === recipe.id);
        const revenue = salesForRecipe.reduce((acc, s) => acc + s.totalValue, 0);
        
        // Cost calc
        const batchCost = recipe.items.reduce((acc, item) => {
          const ing = ingredients.find(i => i.id === item.ingredientId);
          if (!ing || ing.quantity === 0) return acc;
          return acc + ((ing.price / ing.quantity) * item.quantityUsed);
        }, 0);
        const unitCost = batchCost / (recipe.yields || 1);
        const totalCost = unitCost * item.value;

        return {
          name: item.name,
          quantity: item.value,
          revenue,
          profit: revenue - totalCost
        };
     });
  }, [salesByRecipe, filteredSales, recipes, ingredients]);


  // Handlers for AI
  const handleAnalyze = async () => {
    setLoadingAI(true);
    const analysis = await analyzeProfitability(recipes, filteredSales, ingredients);
    setAiAnalysis(analysis);
    setLoadingAI(false);
  };

  const handleIdea = async () => {
    setLoadingAI(true);
    const idea = await suggestNewFlavor(ingredients);
    setFlavorIdea(idea);
    setLoadingAI(false);
  };

  const COLORS = ['#8a6a5c', '#d4af37', '#a18072', '#e0cec7', '#5e4339', '#82ca9d', '#8884d8'];

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex justify-between items-center bg-white p-4 rounded-xl shadow-sm border border-chocolate-100">
         <div className="flex items-center gap-2 text-chocolate-800 font-medium">
            <Filter size={18} /> Filtrar Período:
         </div>
         <div className="flex bg-chocolate-50 p-1 rounded-lg">
            <button 
              onClick={() => setFilter('today')}
              className={`px-4 py-1 rounded-md text-sm font-medium transition-all ${filter === 'today' ? 'bg-white text-chocolate-800 shadow-sm' : 'text-chocolate-400 hover:text-chocolate-600'}`}
            >
              Hoje
            </button>
            <button 
              onClick={() => setFilter('month')}
              className={`px-4 py-1 rounded-md text-sm font-medium transition-all ${filter === 'month' ? 'bg-white text-chocolate-800 shadow-sm' : 'text-chocolate-400 hover:text-chocolate-600'}`}
            >
              Este Mês
            </button>
            <button 
              onClick={() => setFilter('all')}
              className={`px-4 py-1 rounded-md text-sm font-medium transition-all ${filter === 'all' ? 'bg-white text-chocolate-800 shadow-sm' : 'text-chocolate-400 hover:text-chocolate-600'}`}
            >
              Tudo
            </button>
         </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl shadow border border-chocolate-100">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-green-100 rounded-lg text-green-700">
              <DollarSign size={24} />
            </div>
            <h3 className="text-sm font-medium text-chocolate-500">Faturamento ({filter === 'today' ? 'Hoje' : filter === 'month' ? 'Mês' : 'Total'})</h3>
          </div>
          <p className="text-2xl font-bold text-chocolate-900">R$ {totalRevenue.toFixed(2)}</p>
        </div>

        <div className="bg-white p-6 rounded-xl shadow border border-chocolate-100">
           <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-blue-100 rounded-lg text-blue-700">
              <TrendingUp size={24} />
            </div>
            <h3 className="text-sm font-medium text-chocolate-500">Lucro Estimado</h3>
          </div>
          <p className="text-2xl font-bold text-chocolate-900">R$ {estimatedProfit.toFixed(2)}</p>
          <span className="text-xs text-chocolate-400">Margem real baseada no custo</span>
        </div>

        <div className="bg-white p-6 rounded-xl shadow border border-chocolate-100">
           <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-gold-500/20 rounded-lg text-gold-600">
              <Award size={24} />
            </div>
            <h3 className="text-sm font-medium text-chocolate-500">Mais Vendido</h3>
          </div>
          <p className="text-lg font-bold text-chocolate-900 truncate">
            {salesByRecipe[0]?.name || "Nenhuma venda"}
          </p>
          <span className="text-xs text-chocolate-400">{salesByRecipe[0]?.value || 0} unidades no período</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Charts Column */}
        <div className="space-y-6">
            <div className="bg-white p-6 rounded-xl shadow border border-chocolate-100 min-h-[300px]">
              <h3 className="text-lg font-bold text-chocolate-800 mb-6 flex items-center gap-2">
                 <TrendingUp size={18} /> Vendas por Sabor (Qtd)
              </h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={salesByRecipe}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eaddd7" />
                  <XAxis dataKey="name" stroke="#8a6a5c" tick={{fontSize: 10}} interval={0} />
                  <YAxis stroke="#8a6a5c" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #eaddd7' }}
                    cursor={{fill: '#f2e8e5'}}
                  />
                  <Bar dataKey="value" fill="#8a6a5c" radius={[4, 4, 0, 0]} name="Qtd" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-white p-6 rounded-xl shadow border border-chocolate-100 min-h-[300px]">
              <h3 className="text-lg font-bold text-chocolate-800 mb-6 flex items-center gap-2">
                 <PieChartIcon size={18} /> Distribuição de Vendas
              </h3>
              <div className="flex justify-center">
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={salesByRecipe}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {salesByRecipe.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #eaddd7' }} />
                    <Legend iconType="circle" />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
        </div>

        {/* AI & Data Column */}
        <div className="space-y-6">
          
          {/* Detailed Table */}
          <div className="bg-white rounded-xl shadow border border-chocolate-100 overflow-hidden">
             <div className="p-4 border-b border-chocolate-100 bg-chocolate-50/50 flex items-center gap-2">
                <TableIcon size={18} className="text-chocolate-600" />
                <h3 className="font-bold text-chocolate-800">Detalhamento Financeiro</h3>
             </div>
             <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
               <table className="min-w-full divide-y divide-chocolate-100">
                 <thead className="bg-chocolate-50 sticky top-0">
                   <tr>
                     <th className="px-4 py-3 text-left text-xs font-medium text-chocolate-600 uppercase">Sabor</th>
                     <th className="px-4 py-3 text-center text-xs font-medium text-chocolate-600 uppercase">Qtd</th>
                     <th className="px-4 py-3 text-right text-xs font-medium text-chocolate-600 uppercase">Receita</th>
                     <th className="px-4 py-3 text-right text-xs font-medium text-chocolate-600 uppercase">Lucro</th>
                   </tr>
                 </thead>
                 <tbody className="bg-white divide-y divide-chocolate-100">
                   {tableData.map((row, idx) => (
                     <tr key={idx} className="hover:bg-chocolate-50/30">
                       <td className="px-4 py-2 text-sm font-medium text-chocolate-900">{row.name}</td>
                       <td className="px-4 py-2 text-sm text-center text-chocolate-600">{row.quantity}</td>
                       <td className="px-4 py-2 text-sm text-right text-chocolate-600">R$ {row.revenue.toFixed(2)}</td>
                       <td className="px-4 py-2 text-sm text-right text-green-600 font-medium">R$ {row.profit.toFixed(2)}</td>
                     </tr>
                   ))}
                   {tableData.length === 0 && (
                     <tr><td colSpan={4} className="p-4 text-center text-sm text-chocolate-400">Sem dados no período.</td></tr>
                   )}
                 </tbody>
               </table>
             </div>
          </div>

          {/* AI Analysis Card */}
          <div className="bg-gradient-to-br from-chocolate-900 to-chocolate-800 text-chocolate-50 p-6 rounded-xl shadow-lg relative overflow-hidden">
             <div className="absolute top-0 right-0 p-4 opacity-10">
                <Sparkles size={100} />
             </div>
             <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
               <Sparkles className="text-gold-500" /> Consultor Inteligente
             </h3>
             
             {!aiAnalysis ? (
               <div className="text-center py-4">
                 <p className="mb-4 text-chocolate-200 text-sm">
                   Obtenha insights sobre como melhorar sua lucratividade baseada nos dados filtrados ({filter === 'today' ? 'hoje' : filter === 'month' ? 'deste mês' : 'gerais'}).
                 </p>
                 <button 
                  onClick={handleAnalyze}
                  disabled={loadingAI || filteredSales.length === 0}
                  className="bg-gold-600 hover:bg-gold-500 disabled:bg-gray-500 text-white px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50"
                 >
                   {loadingAI ? 'Analisando...' : 'Analisar Lucratividade'}
                 </button>
               </div>
             ) : (
               <div className="bg-white/10 p-4 rounded-lg backdrop-blur-sm">
                 <div className="markdown text-sm space-y-2">
                    {/* Basic parsing of bullet points if API returns them */}
                    {aiAnalysis.split('\n').map((line, i) => (
                      <p key={i}>{line}</p>
                    ))}
                 </div>
                 <button onClick={() => setAiAnalysis(null)} className="mt-4 text-xs text-gold-500 underline">Limpar</button>
               </div>
             )}
          </div>

           {/* New Flavor Card */}
           <div className="bg-white p-6 rounded-xl shadow border border-chocolate-200">
             <h3 className="text-lg font-bold text-chocolate-800 mb-4 flex items-center gap-2">
               <Lightbulb className="text-chocolate-500" /> Laboratório de Sabores
             </h3>
             {!flavorIdea ? (
               <div className="flex justify-between items-center">
                 <p className="text-sm text-chocolate-600">Sem ideias? Deixe a IA sugerir uma combinação com seus ingredientes.</p>
                 <button 
                   onClick={handleIdea}
                   disabled={loadingAI}
                   className="bg-chocolate-100 text-chocolate-800 px-3 py-2 rounded hover:bg-chocolate-200 text-sm font-medium"
                 >
                   {loadingAI ? 'Pensando...' : 'Sugerir'}
                 </button>
               </div>
             ) : (
               <div className="bg-chocolate-50 p-4 rounded-lg border border-chocolate-100">
                  <h4 className="font-bold text-chocolate-900">{flavorIdea.name}</h4>
                  <p className="text-sm text-chocolate-700 italic mt-1">{flavorIdea.description}</p>
                  <button onClick={() => setFlavorIdea(null)} className="mt-2 text-xs text-chocolate-500 underline">Fechar</button>
               </div>
             )}
           </div>

        </div>
      </div>
    </div>
  );
};