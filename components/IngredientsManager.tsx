import React, { useState } from 'react';
import { Plus, Trash2, Package } from 'lucide-react';
import { Ingredient, UnitType } from '../types';
import { generateId } from '../utils';

interface IngredientsManagerProps {
  ingredients: Ingredient[];
  setIngredients: React.Dispatch<React.SetStateAction<Ingredient[]>>;
}

export const IngredientsManager: React.FC<IngredientsManagerProps> = ({ ingredients, setIngredients }) => {
  const [newIngredient, setNewIngredient] = useState<Omit<Ingredient, 'id'>>({
    name: '',
    price: 0,
    quantity: 0,
    unit: UnitType.GRAMS,
    supplier: '',
  });

  const handleAdd = () => {
    if (!newIngredient.name || newIngredient.price <= 0 || newIngredient.quantity <= 0) return;
    
    setIngredients(prev => [
      ...prev,
      { ...newIngredient, id: generateId() }
    ]);
    setNewIngredient({
      name: '',
      price: 0,
      quantity: 0,
      unit: UnitType.GRAMS,
      supplier: '',
    });
  };

  const handleDelete = (id: string) => {
    setIngredients(prev => prev.filter(i => i.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl shadow-md border border-chocolate-200">
        <h2 className="text-xl font-bold text-chocolate-800 mb-4 flex items-center gap-2">
          <Package size={20} /> Novo Ingrediente
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-chocolate-600 mb-1">Nome</label>
            <input
              type="text"
              value={newIngredient.name}
              onChange={e => setNewIngredient({ ...newIngredient, name: e.target.value })}
              className="w-full p-2 border border-chocolate-300 rounded focus:ring-2 focus:ring-chocolate-500 outline-none"
              placeholder="Ex: Chocolate Meio Amargo"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-chocolate-600 mb-1">Fornecedor</label>
            <input
              type="text"
              value={newIngredient.supplier}
              onChange={e => setNewIngredient({ ...newIngredient, supplier: e.target.value })}
              className="w-full p-2 border border-chocolate-300 rounded focus:ring-2 focus:ring-chocolate-500 outline-none"
              placeholder="Ex: Atacadão Doce"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
             <div>
                <label className="block text-sm font-medium text-chocolate-600 mb-1">Preço Pago (R$)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={newIngredient.price}
                  onChange={e => setNewIngredient({ ...newIngredient, price: parseFloat(e.target.value) })}
                  className="w-full p-2 border border-chocolate-300 rounded focus:ring-2 focus:ring-chocolate-500 outline-none"
                />
             </div>
             <div>
                <label className="block text-sm font-medium text-chocolate-600 mb-1">Qtd. Comprada</label>
                <div className="flex">
                  <input
                    type="number"
                    min="0"
                    value={newIngredient.quantity}
                    onChange={e => setNewIngredient({ ...newIngredient, quantity: parseFloat(e.target.value) })}
                    className="w-full p-2 border-y border-l border-chocolate-300 rounded-l focus:ring-2 focus:ring-chocolate-500 outline-none"
                  />
                  <select
                    value={newIngredient.unit}
                    onChange={e => setNewIngredient({ ...newIngredient, unit: e.target.value as UnitType })}
                    className="bg-chocolate-50 border border-chocolate-300 rounded-r px-2 text-sm text-chocolate-800 focus:outline-none"
                  >
                    {Object.values(UnitType).map(u => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>
             </div>
          </div>
        </div>
        <button
          onClick={handleAdd}
          className="mt-4 bg-chocolate-600 hover:bg-chocolate-700 text-white px-4 py-2 rounded flex items-center gap-2 transition-colors"
        >
          <Plus size={18} /> Adicionar Estoque
        </button>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-md border border-chocolate-200 overflow-hidden">
        <h3 className="text-lg font-bold text-chocolate-800 mb-4">Estoque de Ingredientes</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-chocolate-100">
            <thead className="bg-chocolate-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-chocolate-600 uppercase tracking-wider">Nome</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-chocolate-600 uppercase tracking-wider">Fornecedor</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-chocolate-600 uppercase tracking-wider">Custo / Unidade</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-chocolate-600 uppercase tracking-wider">Ações</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-chocolate-100">
              {ingredients.map((ing) => {
                const costPerUnit = ing.quantity > 0 ? ing.price / ing.quantity : 0;
                return (
                  <tr key={ing.id} className="hover:bg-chocolate-50/50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-chocolate-900 font-medium">{ing.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-chocolate-600">{ing.supplier}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-chocolate-600">
                      R$ {costPerUnit.toFixed(4)} / {ing.unit}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button onClick={() => handleDelete(ing.id)} className="text-red-500 hover:text-red-700">
                        <Trash2 size={18} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {ingredients.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-10 text-center text-chocolate-400">
                    Nenhum ingrediente cadastrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};