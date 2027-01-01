import type { Snapshot } from "./api";
export function mountShop(
  initial: Snapshot,
  notify: (message: string) => void,
): () => void;
export const handlers: {
  showTab(t: string, stockPanel?: "update" | "all" | "add"): void;
  selectSaleCustomer(encoded: string): void;
  showCustomerMatches(): void;
  openQuickCustomerForm(): void;
  clearSaleCustomer(): void;
  commitSaleItem(): void;
  calcSaleTotal(): void;
  syncSalePayment(): void;
  saveSale(printAfter?: boolean | "ask"): void;
  renderSalesHistory(): void;
  showStockPanel(which: string): void;
  renderStockPicker(): void;
  showStockEditForm(id:string): void;
  lookupBarcode(): void;
  addStock(): void;
  renderStockList(): void;
  resetStickerSheet(): void;
  printReportPDF(kind: string): void;
  renderStockAlerts(): void;
  renderStockPriceList(): void;
  printEmployeePriceList(): void;
  openCustomerProfileForm(encoded?: string): void;
  renderCustomers(): void;
  addEmployee(): void;
  attachPurchasePhoto(type: string, input: HTMLInputElement): void;
  addPurchaseBillItem(): void;
  savePurchaseLoss(): void;
  saveArtisanJob(): void;
  issuePacking(): void;
  saveShopDetails(): void;
  togglePasswordVisibility(inputId: string, button: HTMLButtonElement): void;
  changeMyPassword(): void;
  saveOwnerRecoveryPin(): void;
  refreshAccountHeads(): void;
  saveAccountEntry(): void;
  addAccountHead(): void;
  printAccountReport(): void;
  renderAccounts(): void;
  exportData(): void;
  importData(input: HTMLInputElement): void;
  logout(): void;
  setAppLanguage(lang: string): void;
};
