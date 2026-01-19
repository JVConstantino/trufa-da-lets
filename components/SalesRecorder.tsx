import React, { useState } from 'react';
import { Recipe, Sale } from '../types';
import { ShoppingBag, TrendingUp, Calendar, Pencil, Trash2, X } from 'lucide-react';
import { generateId } from '../utils';

interface SalesRecorderProps {
  recipes: Recipe[];
  sales: Sale[];
  setSales: React.Dispatch<React.SetStateAction<Sale[]>>;
}

export const SalesRecorder: React.FC<SalesRecorderProps> = ({ recipes, sales, setSales }) => {
  const [selectedRecipeId, setSelectedRecipeId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [editingId, setEditingId] = useState<string | null>(null);

  const handleSaveSale = () => {
    const recipe = recipes.find(r => r.id === selectedRecipeId);
    if (!recipe || quantity <= 0) return;

    if (editingId) {
      // Update
      setSales(prev => prev.map(s => s.id === editingId ? {
        ...s,
        recipeId: selectedRecipeId,
        quantity,
        totalValue: recipe.salePrice * quantity,
        date
      } : s));
      setEditingId(null);
    } else {
      // Create
      const newSale: Sale = {
        id: generateId(),
        recipeId: selectedRecipeId,
        quantity,
        totalValue: recipe.salePrice * quantity,
        date,
      };
      setSales([newSale, ...sales]);
    }
    
    // Reset Form (keep date for convenience)
    setQuantity(1);
    setSelectedRecipeId('');
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Tem certeza que deseja apagar este registro de venda?')) {
      setSales(prev => prev.filter(s => s.id !== id));
      if (editingId === id) cancelEdit();
    }
  };

  const handleEdit = (sale: Sale) => {
    setSelectedRecipeId(sale.recipeId);
    setQuantity(sale.quantity);
    setDate(sale.date);
    setEditingId(sale.id);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setSelectedRecipeId('');
    setQuantity(1);
    setDate(new Date().toISOString().split('T')[0]);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Entry Form */}
      <div className="lg:col-span-1 space-y-6">
        <div className={`p-6 rounded-xl shadow-md border transition-colors ${editingId ? 'bg-blue-50 border-blue-200' : 'bg-white border-chocolate-200'}`}>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-chocolate-800 flex items-center gap-2">
              <ShoppingBag size={20} /> {editingId ? 'Editar Venda' : 'Registrar Venda'}
            </h2>
            {editingId && (
              <button onClick={cancelEdit} className="text-gray-500 hover:text-red-500">
                <X size={20} />
              </button>
            )}
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-chocolate-600 mb-1">Data</label>
              <input 
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full p-2 border border-chocolate-300 rounded focus:ring-2 focus:ring-chocolate-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-chocolate-600 mb-1">Sabor</label>
              <select
                value={selectedRecipeId}
                onChange={e => setSelectedRecipeId(e.target.value)}
                className="w-full p-2 border border-chocolate-300 rounded focus:ring-2 focus:ring-chocolate-500 outline-none"
              >
                <option value="">Selecione...</option>
                {recipes.map(r => (
                  <option key={r.id} value={r.id}>{r.name} - R${r.salePrice.toFixed(2)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-chocolate-600 mb-1">Quantidade</label>
              <input
                type="number"
                min="1"
                value={quantity}
                onChange={e => setQuantity(parseInt(e.target.value) || 1)}
                className="w-full p-2 border border-chocolate-300 rounded focus:ring-2 focus:ring-chocolate-500 outline-none"
              />
            </div>
            <div className="pt-2">
              <div className="flex justify-between text-sm mb-2 text-chocolate-800 font-bold">
                <span>Total:</span>
                <span>
                   R$ {selectedRecipeId 
                      ? ((recipes.find(r => r.id === selectedRecipeId)?.salePrice || 0) * quantity).toFixed(2) 
                      : '0.00'}
                </span>
              </div>
              <button
                onClick={handleSaveSale}
                disabled={!selectedRecipeId}
                className={`w-full text-white py-2 rounded font-medium transition-colors ${
                  editingId 
                    ? 'bg-blue-600 hover:bg-blue-700' 
                    : 'bg-chocolate-600 hover:bg-chocolate-700 disabled:bg-chocolate-300'
                }`}
              >
                {editingId ? 'Atualizar Venda' : 'Confirmar Venda'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* History */}
      <div className="lg:col-span-2">
        <div className="bg-white p-6 rounded-xl shadow-md border border-chocolate-200">
          <h2 className="text-xl font-bold text-chocolate-800 mb-4 flex items-center gap-2">
            <TrendingUp size={20} /> Histórico Recente
          </h2>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-chocolate-100">
              <thead className="bg-chocolate-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-chocolate-600 uppercase">Data</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-chocolate-600 uppercase">Sabor</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-chocolate-600 uppercase">Qtd</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-chocolate-600 uppercase">Total</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-chocolate-600 uppercase">Ações</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-chocolate-100">
                {sales.map(sale => {
                  const recipe = recipes.find(r => r.id === sale.recipeId);
                  return (
                    <tr key={sale.id} className={`hover:bg-chocolate-50/30 ${editingId === sale.id ? 'bg-blue-50' : ''}`}>
                      <td className="px-4 py-3 text-sm text-chocolate-600">
                        <div className="flex items-center gap-1">
                          <Calendar size={14} /> {new Date(sale.date).toLocaleDateString('pt-BR')}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-chocolate-900">
                        {recipe ? recipe.name : 'Receita excluída'}
                      </td>
                      <td className="px-4 py-3 text-sm text-chocolate-800 text-center">
                        {sale.quantity}
                      </td>
                      <td className="px-4 py-3 text-sm font-bold text-chocolate-600 text-right">
                        R$ {sale.totalValue.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-right text-sm">
                        <div className="flex justify-end gap-2">
                          <button 
                            onClick={() => handleEdit(sale)} 
                            className="text-chocolate-400 hover:text-blue-500 transition-colors"
                            title="Editar"
                          >
                            <Pencil size={16} />
                          </button>
                          <button 
                            onClick={() => handleDelete(sale.id)} 
                            className="text-chocolate-400 hover:text-red-500 transition-colors"
                            title="Excluir"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {sales.length === 0 && (
                   <tr>
                     <td colSpan={5} className="py-8 text-center text-chocolate-400">Nenhuma venda registrada.</td>
                   </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};