export const formatMoney = (minor: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: minor % 100 ? 2 : 0,
  }).format(minor / 100);
