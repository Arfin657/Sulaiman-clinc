sed -i 's@const price = mrp;@const productAmt = parseFloat(pMedPrice) || 0;@g' src/views/StocksView.tsx
sed -i 's@unitPrice: price,@unitPrice: productAmt / (qty || 1),@g' src/views/StocksView.tsx
sed -i 's@totalPrice: qty \* price@totalPrice: productAmt@g' src/views/StocksView.tsx
