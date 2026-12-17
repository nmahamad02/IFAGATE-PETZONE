import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ReportsService {
  //private url = 'http://157.175.235.195:5075/api';
private url = 'https://ifagate-petzone-api.theworkpc.com/api'

  constructor(private http:HttpClient) { }

  getBusinessCount(country: string,type: string) {
    return this.http.get(this.url + '/report/get-business-count/' + country + '/' + type)
  }    
  
  getCustomerCount() {
    return this.http.get(this.url + '/report/get-customer-count')
  }  

  getBusinessList(country: string,type: string) {
    return this.http.get(this.url + '/report/get-business-list/' + country + '/' + type)
  }

  getCustomerList() {
    return this.http.get(this.url + '/report/get-customer-list')
  }  
  
  getProductList() {
    return this.http.get(this.url + '/report/get-product-list')
  } 
  
  getLocationList() {
    return this.http.get(this.url + '/report/get-location-list')
  }

  getSupplierNatureList() {
    return this.http.get(this.url + '/report/get-supplier-nature')
  }  
  
  getSupplierCategoryList() {
    return this.http.get(this.url + '/report/get-supplier-category')
  }

  getYearwiseCountrywiseList() {
    return this.http.get(this.url + '/report/get-yearwise-countrywise-list')
  }

  getMonthwiseSalesdata(country: string) {
    return this.http.get(this.url + '/report/get-monthwise-salesdata/' + country)
  }

  getCustomerSoa(compcode: string, type: string,pcode: string) {
    return this.http.get(this.url + '/report/get-customer-soa/' + compcode + '/' + type + '/' + pcode)
  }

  getFreeInvoiceSoa(compcode: string) {
    return this.http.get(this.url + '/report/free-invoice-soa/' + compcode)
  }

  getApCustomerSoa(compcode: string, type: string,pcode: string) {
    return this.http.get(this.url + '/report/get-ap-customer-soa/' + compcode + '/' + type + '/' + pcode)
  }

  getApCustomerTrnList(compcode: string, type: string,pcode: string) {
    return this.http.get(this.url + '/report/get-ap-customer-transaction-listing/' + compcode + '/' + type + '/' + pcode)
  }

  getGLTrnList(compcode: string,glcode: string) {
    return this.http.get(this.url + '/report/get-gl-transaction-listing/' + compcode + '/' + glcode)
  }

  getGLTransactionList(fromdate: string, todate: string, glcode: string, compcode: string) {
    return this.http.get(this.url + '/report/get-gl-tran-listing/' + fromdate + '/' + todate + '/' + glcode  + '/' + compcode)
  }  
  
  getInterCompanyTranListing(fromdate: string, todate: string, glcode: string, compcode: string) {
    return this.http.get(this.url + '/report/get-intercompany-tran-listing/' + fromdate + '/' + todate + '/' + glcode+ '/' + compcode)
  }

  getSupplierSOA(compcode: string,pcode: string, enddate: string) {
    return this.http.get(this.url + '/report/get-supplier-soa/' + compcode + '/' + pcode + '/' + enddate)
  }  
  
  getSupplierAgeingData(compcode: string, enddate: string) {
    return this.http.get(this.url + '/report/get-supplier-ageing-data/' + compcode + '/' + enddate)
  }

  getSupplierOutstanding(compcode: string, pcode: string, enddate: string) {
    return this.http.get(this.url + '/report/get-supplier-outstanding/' + compcode + '/' + pcode + '/' + enddate)
  }

  getParentSoa(parentcode: string, compcode: string) {
    return this.http.get(this.url + '/report/get-parent-soa', {
      params: { parentcode, compcode }
    })
  }

  getCustomerOpenSoa(type: string,pcode: string) {
    return this.http.get(this.url + '/report/get-customer-open-soa/' + type + '/' + pcode)
  }

  getParentOpenSoa(parentcode: string) {
    return this.http.get(this.url + '/report/get-parent-open-soa/' + parentcode)
  }

  getIndustry() {
    return this.http.get(this.url + '/report/get-industry')
  }

  getSalesUnits() {
    return this.http.get(this.url + '/report/get-salesunits')
  }

  getOrganisation() {
    return this.http.get(this.url + '/report/get-organisation')
  }

  getSalesPerson() {
    return this.http.get(this.url + '/report/get-salesperson')
  }

  getParent(country: string, type: string) {
    return this.http.get(this.url + '/report/get-parent/' + country + '/' + type)
  }

  getParentFromOrg(org: string,country: string, type: string) {
    return this.http.get(this.url + '/report/get-parent-from-organisation/' + org + '/' + country+ '/' + type)
  }

  getParentFromSlp(slp: string,country: string, type: string) {
    return this.http.get(this.url + '/report/get-parent-from-salesperson/' + slp + '/' + country + '/' + type)
  }

  getCategory() {
    return this.http.get(this.url + '/report/get-category')
  }

  getSubcategory() {
    return this.http.get(this.url + '/report/get-subcategory')
  }

  getCountry() {
    return this.http.get(this.url + '/report/get-country')
  }

  getLocation() {
    return this.http.get(this.url + '/report/get-location')
  }

  searchCustomer(search: string) {
    return this.http.get(this.url + '/report/search-customer/' + search)
  }

  getMonthlySales() {
    return this.http.get(this.url + '/report/get-monthly-sales')
  }

  getMonthwiseSalesSummary() {
    return this.http.get(this.url + '/report/get-monthwise-sales-summary')
  }

  getLocationwiseMonthlySales(loc: string) {
    return this.http.get(this.url + '/report/get-locationwise-monthly-sales/' + loc)
  }

  getItemwisePeriodSales(startDate: string, endDate: string, location: string, customer: string) {
    return this.http.get(this.url + '/report/get-itemwise-period-sales/'  + startDate + '/' + endDate + '/' + location + '/' + customer)
  }  
  
  getVoucherwisePeriodSales(startDate: string, endDate: string, location: string, customer: string) {
    return this.http.get(this.url + '/report/get-voucherwise-period-sales/'  + startDate + '/' + endDate + '/' + location + '/' + customer)
  }

  getCustomerwisePeriodSalesByLocation( startDate: string, endDate: string, location: string) {
    return this.http.get(this.url + '/report/get-customerwise-period-sales/' + startDate + '/' + endDate + '/' + location);
  }

  getLocationwiseProfit( startDate: string, endDate: string, location: string) {
    return this.http.get(this.url + '/report/get-locationwise-profit/' + startDate + '/' + endDate + '/' + location);
  }

  getCostVerificationCostDetails(productId: string) {
    return this.http.get(this.url + '/report/get-cost-verification-details/' + productId);
  }

  getCostVerificationCostTransactions(startDate: string, endDate: string, productId: string, locationId: string) {
    return this.http.get(this.url + '/report/get-cost-verification-transactions/' + productId + '/' + startDate + '/' + endDate + '/' + locationId);
  }

  getProductListPostGres() {
    return this.http.get(this.url + '/report/get-product-list-postgres')
  } 

  getFastMovingBrand(period: string) {
    return this.http.get(this.url + '/report/get-fast-moving-brand/'  + period)
  }  
  
  getSlowMovingBrand(period: string) {
    return this.http.get(this.url + '/report/get-slow-moving-brand/'  + period)
  }  

    getCATOVR() {
    return this.http.get(this.url + '/report/get-CATOVR');
  }

  clearCATOVR() {
    return this.http.get(this.url + '/report/clear-CATOVR');
  }

  postCATOVR(row: any) {
    const headers = new HttpHeaders().set('Content-Type', 'application/json');

    const newRow = {
      ORGNISATION: row.ORGNISATION,
      ParentCode: row.ParentCode,          // only if exists
      PARENTNAMEID: row.PARENTNAMEID,      // only if exists
      BALANCE: row.BALANCE,
      OVERDUE: row.OVERDUE,
      COLLECTED: row.COLLECTED,
      CURRENT: row.CURRENT,
      Thirty_DAYS: row.Thirty_DAYS,
      Sixty_DAYS: row.Sixty_DAYS,
      Ninety_DAYS: row.Ninety_DAYS,
      OneTwenty_DAYS: row.OneTwenty_DAYS,
      ABOVE_120_DAYS: row.ABOVE_120_DAYS,
      REMARKS: row.REMARKS
    };

  return this.http.post(
    this.url + '/report/add-CATOVR',
    JSON.stringify(newRow),
    { headers: headers }
  );
}

  getSLPANSYS() {
    return this.http.get(this.url + '/report/get-SLPANSYS');
  }

  clearSLPANSYS() {
    return this.http.get(this.url + '/report/clear-SLPANSYS');
  }

  postSLPANSYS(row: any) {
    const headers = new HttpHeaders().set('Content-Type', 'application/json');

    const newRow = {
      Salesperson: row.SALESMAN,      // only if exists
      BALANCE: row.OUTSTANDING,
      OVERDUE: row.OVERDUE,
      COLLECTED: row.COLLECTION,
    };

  return this.http.post(
    this.url + '/report/add-SLPANSYS',
    JSON.stringify(newRow),
    { headers: headers }
  );
}

  getCATANSYS() {
    return this.http.get(this.url + '/report/get-CATANSYS');
  }

  clearCATANSYS() {
    return this.http.get(this.url + '/report/clear-CATANSYS');
  }

  postCATANSYS(row: any) {
    const headers = new HttpHeaders().set('Content-Type', 'application/json');

    const newRow = {
      ORGNISATION: row.CATEGORY,
      BALANCE: row.OUTSTANDING,
      OVERDUE: row.OVERDUE,
      COLLECTED: row.COLLECTION,
      BUSINESS: row.BUSINESS,
    };
    console.log(newRow)

  return this.http.post(
    this.url + '/report/add-CATANSYS',
    JSON.stringify(newRow),
    { headers: headers }
  );
}

getLocationProductCount(year: number, month: number) {
    return this.http.get(this.url + '/report/get-location-product-count/' + year + '/' + month);
}

getProductInTransit(year: number, category: string) {
  return this.http.get(this.url + '/report/get-product-in-transit/' + year + '/' + category);
}

getWholesaleCostReport(year: number, month: number) {
  return this.http.get(this.url + '/report/get-wholesale-cost-report/' + year + '/' + month);
}

getSupplierAPSOA(custcode: string, compcode: string, fromdate: string, todate: string) {
  return this.http.get(this.url + '/report/coa-get-supplier-AP-soa/' + custcode + '/' + compcode + '/' + fromdate + '/' + todate);
}

}