sed -i 's/      7: { cellWidth: 18 },  \/\/ Unit Purchase Price/      7: { cellWidth: 20 }   \/\/ Product Amount/g' src/utils/pdfGenerator.ts
sed -i '/      8: { cellWidth: 20 }   \/\/ Total Amount/d' src/utils/pdfGenerator.ts
