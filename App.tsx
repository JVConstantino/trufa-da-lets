import React, { useState, useEffect } from 'react';
import { LayoutDashboard, Cherry, ScrollText, DollarSign, Database, WifiOff } from 'lucide-react';
import { Ingredient, Recipe, Sale } from './types';
import { Dashboard } from './components/Dashboard';
import { IngredientsManager } from './components/IngredientsManager';
import { RecipeBuilder } from './components/RecipeBuilder';
import { SalesRecorder } from './components/SalesRecorder';
import { initDB, getAll, syncStore } from './services/db';

const App: React.FC = () => {
  // Global State
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [dbReady, setDbReady] = useState(false);

  // Initial Load from DB
  useEffect(() => {
    const loadData = async () => {
      try {
        const isConnected = await initDB();
        setDbReady(isConnected);

        if (isConnected) {
          const [ings, recs, sls] = await Promise.all([
            getAll('ingredients'),
            getAll('recipes'),
            getAll('sales')
          ]);
          setIngredients(ings);
          setRecipes(recs);
          setSales(sls);
        } else {
          console.warn("Iniciando em modo offline (sem conexão com Appwrite)");
        }
      } catch (e) {
        console.error("Failed to load DB", e);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // Sync State to DB (Only if connected)
  useEffect(() => {
    if (dbReady) syncStore('ingredients', ingredients);
  }, [ingredients, dbReady]);

  useEffect(() => {
    if (dbReady) syncStore('recipes', recipes);
  }, [recipes, dbReady]);

  useEffect(() => {
    if (dbReady) syncStore('sales', sales);
  }, [sales, dbReady]);

  // Navigation
  const [view, setView] = useState<'dashboard' | 'ingredients' | 'recipes' | 'sales'>('dashboard');

  const navItems = [
    { id: 'dashboard', label: 'Painel', icon: LayoutDashboard },
    { id: 'ingredients', label: 'Estoque', icon: Cherry },
    { id: 'recipes', label: 'Receitas', icon: ScrollText },
    { id: 'sales', label: 'Vendas', icon: DollarSign },
  ] as const;

  if (loading) {
    return (
      <div className="min-h-screen bg-chocolate-50 flex flex-col items-center justify-center text-chocolate-800">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-chocolate-600 mb-4"></div>
        <p className="font-medium">Conectando ao servidor...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-chocolate-50 flex flex-col md:flex-row">

      {/* Sidebar (Desktop) */}
      <aside className="hidden md:flex w-64 bg-chocolate-900 text-chocolate-50 flex-col fixed h-full z-10">
        <div className="p-6 border-b border-chocolate-800">
          <h1 className="text-2xl font-bold text-gold-500 tracking-tight">Trufa da Lets</h1>
          <p className="text-xs text-chocolate-300 mt-1">Gestão de Vendas</p>
        </div>
        <nav className="flex-1 py-6 px-3 space-y-1">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => setView(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${view === item.id
                  ? 'bg-chocolate-800 text-gold-500 font-medium'
                  : 'text-chocolate-200 hover:bg-chocolate-800/50 hover:text-white'
                }`}
            >
              <item.icon size={20} />
              {item.label}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-chocolate-800 text-center text-xs text-chocolate-500 flex flex-col items-center gap-2">
          {dbReady ? (
            <div className="flex items-center gap-1 text-green-400">
              <Database size={12} /> <span>Appwrite Online</span>
            </div>
          ) : (
            <div className="flex items-center gap-1 text-red-400" title="Verifique a conexão ou a URL da API">
              <WifiOff size={12} /> <span>Offline / Erro</span>
            </div>
          )}
          &copy; 2024 Trufa da Lets
        </div>
      </aside>

      {/* Mobile Header (Simple) */}
      <header className="md:hidden bg-chocolate-900 text-chocolate-50 p-4 flex justify-between items-center shadow-md z-20 sticky top-0">
        <div className="font-bold text-gold-500 text-lg">Trufa da Lets</div>
        <div className={`flex items-center gap-1 text-xs px-2 py-1 rounded-full ${dbReady ? 'text-green-400 bg-chocolate-800' : 'text-red-300 bg-red-900/50'}`}>
          {dbReady ? <Database size={10} /> : <WifiOff size={10} />}
          <span>{dbReady ? 'Online' : 'Offline'}</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 p-4 md:p-8 overflow-y-auto pb-24 md:pb-8">
        <div className="max-w-6xl mx-auto">
          {!dbReady && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-6 text-sm flex items-center gap-2">
              <WifiOff size={16} />
              Não foi possível conectar ao banco de dados. As alterações não serão salvas. Verifique o console para detalhes.
            </div>
          )}

          <header className="mb-6 md:mb-8">
            <h2 className="text-xl md:text-2xl font-bold text-chocolate-900">
              {navItems.find(i => i.id === view)?.label}
            </h2>
            <p className="text-chocolate-600 text-xs md:text-sm">
              {view === 'dashboard' && 'Visão geral do seu negócio.'}
              {view === 'ingredients' && 'Gerencie seus custos e estoque.'}
              {view === 'recipes' && 'Crie sabores e calcule precificação.'}
              {view === 'sales' && 'Registre suas vendas diárias.'}
            </p>
          </header>

          <div className="animate-fade-in">
            {view === 'dashboard' && <Dashboard sales={sales} recipes={recipes} ingredients={ingredients} />}
            {view === 'ingredients' && <IngredientsManager ingredients={ingredients} setIngredients={setIngredients} />}
            {view === 'recipes' && <RecipeBuilder ingredients={ingredients} recipes={recipes} setRecipes={setRecipes} />}
            {view === 'sales' && <SalesRecorder recipes={recipes} sales={sales} setSales={setSales} />}
          </div>
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-chocolate-900 border-t border-chocolate-800 z-50 flex justify-between items-center px-2 pb-safe">
        {navItems.map(item => (
          <button
            key={item.id}
            onClick={() => setView(item.id)}
            className={`flex-1 flex flex-col items-center justify-center py-3 transition-colors ${view === item.id
                ? 'text-gold-500 bg-gradient-to-t from-chocolate-800 to-transparent'
                : 'text-chocolate-400 hover:text-chocolate-200'
              }`}
          >
            <item.icon size={22} className={view === item.id ? 'stroke-[2.5px]' : 'stroke-2'} />
            <span className="text-[10px] mt-1 font-medium">{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
};

export default App;