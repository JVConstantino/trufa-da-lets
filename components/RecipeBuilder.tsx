import React, { useState, useMemo } from 'react';
import { Plus, Trash2, ChefHat, Sparkles, DollarSign, Pencil, X } from 'lucide-react';
import { Ingredient, Recipe, RecipeItem } from '../types';
import { generateMarketingCopy } from '../services/geminiService';
import { generateId } from '../utils';

interface RecipeBuilderProps {
  ingredients: Ingredient[];
  recipes: Recipe[];
  setRecipes: React.Dispatch<React.SetStateAction<Recipe[]>>;
}

export const RecipeBuilder: React.FC<RecipeBuilderProps> = ({ ingredients, recipes, setRecipes }) => {
  const [name, setName] = useState('');
  const [salePrice, setSalePrice] = useState(0);
  const [yields, setYields] = useState(1);
  const [items, setItems] = useState<RecipeItem[]>([]);
  const [selectedIngredientId, setSelectedIngredientId] = useState('');
  const [currentQty, setCurrentQty] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState<'create' | 'list'>('list');
  
  // State for Editing
  const [editingId, setEditingId] = useState<string | null>(null);

  // AI Marketing Modal
  const [aiSuggestion, setAiSuggestion] = useState<string | null>(null);

  const calculateBatchCost = useMemo(() => {
    return items.reduce((total, item) => {
      const ing = ingredients.find(i => i.id === item.ingredientId);
      if (!ing || ing.quantity === 0) return total;
      const unitCost = ing.price / ing.quantity;
      return total + (unitCost * item.quantityUsed);
    }, 0);
  }, [items, ingredients]);

  const unitCost = calculateBatchCost / (yields || 1);
  const profitMargin = salePrice > 0 ? ((salePrice - unitCost) / salePrice) * 100 : 0;

  const handleAddItem = () => {
    if (!selectedIngredientId || currentQty <= 0) return;
    
    // Check if ingredient already exists in list, if so, sum quantity
    const existingItemIndex = items.findIndex(item => item.ingredientId === selectedIngredientId);
    
    if (existingItemIndex >= 0) {
      const newItems = [...items];
      newItems[existingItemIndex].quantityUsed += currentQty;
      setItems(newItems);
    } else {
      setItems([...items, { ingredientId: selectedIngredientId, quantityUsed: currentQty }]);
    }
    
    setSelectedIngredientId('');
    setCurrentQty(0);
  };

  const handleSaveRecipe = () => {
    if (!name || items.length === 0 || salePrice <= 0) return;
    
    if (editingId) {
      // Update existing recipe
      setRecipes(prev => prev.map(r => r.id === editingId ? {
        ...r,
        name,
        items,
        yields,
        salePrice
      } : r));
    } else {
      // Create new recipe
      const newRecipe: Recipe = {
        id: generateId(),
        name,
        items,
        yields,
        salePrice,
      };
      setRecipes([...recipes, newRecipe]);
    }
    
    resetForm();
    setActiveTab('list');
  };

  const handleEditRecipe = (recipe: Recipe) => {
    setName(recipe.name);
    setSalePrice(recipe.salePrice);
    setYields(recipe.yields);
    setItems(recipe.items);
    setEditingId(recipe.id);
    setActiveTab('create');
  };

  const handleDeleteRecipe = (id: string) => {
    if (window.confirm('Tem certeza que deseja excluir esta receita?')) {
      setRecipes(recipes.filter(r => r.id !== id));
      if (editingId === id) resetForm();
    }
  };

  const resetForm = () => {
    setName('');
    setSalePrice(0);
    setYields(1);
    setItems([]);
    setEditingId(null);
  };

  const handleGenerateCopy = async (recipe: Recipe) => {
    setIsGenerating(true);
    const copy = await generateMarketingCopy(recipe);
    setAiSuggestion(copy);
    setIsGenerating(false);
  };

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex space-x-4 border-b border-chocolate-200 pb-2">
        <button
          onClick={() => { setActiveTab('list'); resetForm(); }}
          className={`pb-2 px-4 font-medium ${activeTab === 'list' ? 'border-b-2 border-chocolate-600 text-chocolate-800' : 'text-chocolate-400'}`}
        >
          Meus Sabores
        </button>
        <button
          onClick={() => setActiveTab('create')}
          className={`pb-2 px-4 font-medium ${activeTab === 'create' ? 'border-b-2 border-chocolate-600 text-chocolate-800' : 'text-chocolate-400'}`}
        >
          {editingId ? 'Editar Receita' : 'Nova Receita'}
        </button>
      </div>

      {activeTab === 'create' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Form */}
          <div className="bg-white p-6 rounded-xl shadow-md border border-chocolate-200">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-chocolate-800 flex items-center gap-2">
                <ChefHat size={20} /> {editingId ? 'Editando Receita' : 'Detalhes da Receita'}
              </h2>
              {editingId && (
                <button onClick={resetForm} className="text-xs text-red-500 hover:text-red-700 flex items-center gap-1">
                  <X size={14} /> Cancelar Edição
                </button>
              )}
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-chocolate-600">Nome do Sabor</label>
                <input
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full p-2 border border-chocolate-300 rounded"
                  placeholder="Ex: Trufa de Maracujá"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-chocolate-600">Rendimento (unidades)</label>
                  <input
                    type="number"
                    min="1"
                    value={yields}
                    onChange={e => setYields(parseInt(e.target.value) || 1)}
                    className="w-full p-2 border border-chocolate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-chocolate-600">Preço de Venda (un)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.10"
                    value={salePrice}
                    onChange={e => setSalePrice(parseFloat(e.target.value))}
                    className="w-full p-2 border border-chocolate-300 rounded"
                  />
                </div>
              </div>

              <div className="border-t border-chocolate-100 pt-4">
                <h3 className="text-sm font-bold text-chocolate-700 mb-2">Adicionar Ingredientes</h3>
                <div className="flex gap-2 mb-2">
                  <select
                    value={selectedIngredientId}
                    onChange={e => setSelectedIngredientId(e.target.value)}
                    className="flex-1 p-2 border border-chocolate-300 rounded text-sm"
                  >
                    <option value="">Selecione...</option>
                    {ingredients.map(i => (
                      <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    placeholder="Qtd"
                    value={currentQty > 0 ? currentQty : ''}
                    onChange={e => setCurrentQty(parseFloat(e.target.value))}
                    className="w-20 p-2 border border-chocolate-300 rounded text-sm"
                  />
                  <button onClick={handleAddItem} className="bg-chocolate-500 text-white p-2 rounded hover:bg-chocolate-600">
                    <Plus size={18} />
                  </button>
                </div>

                <ul className="space-y-2 mt-3 max-h-40 overflow-y-auto">
                  {items.map((item, idx) => {
                    const ing = ingredients.find(i => i.id === item.ingredientId);
                    return (
                      <li key={idx} className="flex justify-between items-center text-sm bg-chocolate-50 p-2 rounded">
                        <span>{ing?.name}</span>
                        <div className="flex items-center gap-3">
                          <span className="font-mono">{item.quantityUsed} {ing?.unit}</span>
                          <button 
                            onClick={() => setItems(items.filter((_, i) => i !== idx))}
                            className="text-red-400 hover:text-red-600"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
            
            <button
              onClick={handleSaveRecipe}
              disabled={items.length === 0 || !name}
              className={`mt-6 w-full text-white py-2 rounded font-medium transition-colors ${
                editingId 
                  ? 'bg-blue-600 hover:bg-blue-700' 
                  : 'bg-green-600 hover:bg-green-700 disabled:bg-gray-300'
              }`}
            >
              {editingId ? 'Atualizar Receita' : 'Salvar Receita'}
            </button>
          </div>

          {/* Cost Preview Card */}
          <div className="bg-chocolate-800 text-chocolate-50 p-6 rounded-xl shadow-lg h-fit sticky top-6">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
              <DollarSign className="text-gold-500" /> Análise de Custos
            </h2>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center border-b border-chocolate-600 pb-2">
                <span className="text-chocolate-200">Custo Total da Receita</span>
                <span className="text-xl font-mono">R$ {calculateBatchCost.toFixed(2)}</span>
              </div>
              
              <div className="flex justify-between items-center border-b border-chocolate-600 pb-2">
                <span className="text-chocolate-200">Custo por Unidade</span>
                <span className="text-xl font-mono text-gold-500">R$ {unitCost.toFixed(2)}</span>
              </div>

              <div className="flex justify-between items-center pt-2">
                <span className="text-chocolate-200">Margem de Lucro</span>
                <div className={`text-2xl font-bold ${profitMargin < 30 ? 'text-red-300' : 'text-green-400'}`}>
                  {profitMargin.toFixed(1)}%
                </div>
              </div>
              
              <div className="mt-4 text-xs text-chocolate-300 bg-chocolate-900/50 p-3 rounded">
                <p>Lucro por unidade: <strong>R$ {(salePrice - unitCost).toFixed(2)}</strong></p>
                <p className="mt-1">Dica: Mantenha a margem acima de 50% para um negócio saudável.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'list' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {recipes.map(recipe => {
             // Recalculate cost dynamically in list view in case ingredients price changed
             const batchCost = recipe.items.reduce((total, item) => {
                const ing = ingredients.find(i => i.id === item.ingredientId);
                if (!ing || ing.quantity === 0) return total;
                return total + ((ing.price / ing.quantity) * item.quantityUsed);
             }, 0);
             const unitC = batchCost / recipe.yields;

             return (
              <div key={recipe.id} className="bg-white rounded-xl shadow-sm border border-chocolate-200 overflow-hidden flex flex-col">
                <div className="p-5 flex-1">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-lg font-bold text-chocolate-900">{recipe.name}</h3>
                    <div className="flex gap-2">
                      <button onClick={() => handleEditRecipe(recipe)} className="text-chocolate-300 hover:text-blue-500">
                        <Pencil size={16} />
                      </button>
                      <button onClick={() => handleDeleteRecipe(recipe.id)} className="text-chocolate-300 hover:text-red-500">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                  <div className="text-sm text-chocolate-600 mb-4">
                    Rende: {recipe.yields} un | Venda: R$ {recipe.salePrice.toFixed(2)}
                  </div>
                  <div className="bg-chocolate-50 rounded p-3 text-sm">
                    <div className="flex justify-between mb-1">
                      <span>Custo Un:</span>
                      <span className="font-mono text-chocolate-800">R$ {unitC.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Lucro:</span>
                      <span className="font-mono text-green-600 font-bold">R$ {(recipe.salePrice - unitC).toFixed(2)}</span>
                    </div>
                  </div>
                </div>
                <div className="bg-chocolate-100 p-3 flex justify-between items-center">
                   <button 
                     onClick={() => handleGenerateCopy(recipe)}
                     className="text-xs flex items-center gap-1 text-chocolate-700 hover:text-chocolate-900 font-medium"
                   >
                     <Sparkles size={14} /> Gerar Mkt AI
                   </button>
                </div>
              </div>
            );
          })}
          {recipes.length === 0 && (
             <div className="col-span-full text-center py-10 text-chocolate-400 bg-white rounded-xl border border-dashed border-chocolate-300">
               Nenhuma receita criada ainda.
             </div>
          )}
        </div>
      )}

      {/* AI Modal */}
      {aiSuggestion && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-chocolate-800 mb-3 flex items-center gap-2">
              <Sparkles className="text-purple-500" /> Sugestão Gemini AI
            </h3>
            <div className="bg-purple-50 p-4 rounded text-chocolate-800 italic mb-4">
              "{aiSuggestion}"
            </div>
            <div className="flex justify-end gap-2">
              <button 
                onClick={() => navigator.clipboard.writeText(aiSuggestion)}
                className="px-4 py-2 text-sm bg-chocolate-100 text-chocolate-800 rounded hover:bg-chocolate-200"
              >
                Copiar
              </button>
              <button 
                onClick={() => setAiSuggestion(null)}
                className="px-4 py-2 text-sm bg-chocolate-600 text-white rounded hover:bg-chocolate-700"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
      
      {isGenerating && (
        <div className="fixed inset-0 bg-white/50 flex items-center justify-center z-50">
           <div className="bg-white p-4 rounded-full shadow-xl flex items-center gap-3">
             <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-chocolate-600"></div>
             <span className="text-chocolate-800 font-medium">Gemini está pensando...</span>
           </div>
        </div>
      )}
    </div>
  );
};