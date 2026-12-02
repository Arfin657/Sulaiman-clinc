import re

with open('src/views/StocksView.tsx', 'r') as f:
    content = f.read()

# Add handleEditPurchaseItem before handleRemovePurchaseItem
content = content.replace('''  const handleRemovePurchaseItem = (index: number) => {
    const updated = [...purchaseItems];''', '''  const handleEditPurchaseItem = (index: number) => {
    const item = purchaseItems[index];
    setPMedName(item.medicineName);
    if (['Tablet', 'Syrup', 'Injection', 'Capsule', 'Drops', 'Cream', 'Ointment', 'Powder', 'Soap'].includes(item.medicineType)) {
      setPMedType(item.medicineType);
      setPMedTypeOther('');
    } else {
      setPMedType('Others');
      setPMedTypeOther(item.medicineType);
    }
    setPMedPack(item.pack || '');
    setPMedQty(item.quantity.toString());
    setPMedPrice(item.totalPrice.toString());
    setPMedMrp(item.mrp ? item.mrp.toString() : '');
    setPMedExpiry(item.expiryDate || '');
    
    const updated = [...purchaseItems];
    updated.splice(index, 1);
    setPurchaseItems(updated);
  };

  const handleRemovePurchaseItem = (index: number) => {
    const updated = [...purchaseItems];''')

# Add the edit button in the render
content = content.replace('''                                  <td className="p-3 text-right">
                                    <button type="button" onClick={() => handleRemovePurchaseItem(idx)} className="text-red-400 p-1 hover:bg-red-400/10 rounded">
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </td>''', '''                                  <td className="p-3 text-right">
                                    <button type="button" onClick={() => handleEditPurchaseItem(idx)} className="text-blue-400 p-1 hover:bg-blue-400/10 rounded mr-2" title="Edit Item">
                                      <Edit className="w-4 h-4" />
                                    </button>
                                    <button type="button" onClick={() => handleRemovePurchaseItem(idx)} className="text-red-400 p-1 hover:bg-red-400/10 rounded" title="Delete Item">
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </td>''')

with open('src/views/StocksView.tsx', 'w') as f:
    f.write(content)

