"use client";

import { useState } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { DailyCollectionReport } from "./_components/daily-collection-report";
import { StudentWiseCollectionReport } from "./_components/student-wise-collection-report";
import { CategoryWiseCollectionReport } from "./_components/category-wise-collection-report";
import { OutstandingFeesReport } from "./_components/outstanding-fees-report";
import { PaymentMethodAnalysisReport } from "./_components/payment-method-analysis-report";
import { GradeSectionFeeSummaryReport } from "./_components/grade-section-fee-summary-report";
import { MonthlyRevenueReport } from "./_components/monthly-revenue-report";
import { FeeStructureReport } from "./_components/fee-structure-report";
import { ReceiptInvoiceReport } from "./_components/receipt-invoice-report";
import { TransportFeeReport } from "./_components/transport-fee-report";
import { DiscountReport } from "./_components/discount-report";

export default function FinanceReportsPage() {
  const [activeTab, setActiveTab] = useState("daily-collection");

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Finance Reports</h1>
        <p className="text-muted-foreground mt-2">
          Comprehensive financial reports and analytics
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="border-b border-gray-200">
          <TabsList className="bg-transparent h-auto p-0 inline-flex w-full justify-start gap-6 overflow-x-auto">
            <TabsTrigger 
              value="daily-collection" 
              className="text-sm font-medium text-gray-600 data-[state=active]:text-gray-900 data-[state=active]:border-b-2 data-[state=active]:border-b-green-500 rounded-none px-0 py-3 border-b-2 border-transparent border-0 border-t-0 border-l-0 border-r-0 data-[state=active]:bg-transparent data-[state=active]:shadow-none dark:data-[state=active]:bg-transparent dark:data-[state=active]:border-0 transition-colors"
            >
              Daily Collection
            </TabsTrigger>
            <TabsTrigger 
              value="student-category" 
              className="text-sm font-medium text-gray-600 data-[state=active]:text-gray-900 data-[state=active]:border-b-2 data-[state=active]:border-b-green-500 rounded-none px-0 py-3 border-b-2 border-transparent border-0 border-t-0 border-l-0 border-r-0 data-[state=active]:bg-transparent data-[state=active]:shadow-none dark:data-[state=active]:bg-transparent dark:data-[state=active]:border-0 transition-colors"
            >
              Student & Category
            </TabsTrigger>
            <TabsTrigger 
              value="outstanding" 
              className="text-sm font-medium text-gray-600 data-[state=active]:text-gray-900 data-[state=active]:border-b-2 data-[state=active]:border-b-green-500 rounded-none px-0 py-3 border-b-2 border-transparent border-0 border-t-0 border-l-0 border-r-0 data-[state=active]:bg-transparent data-[state=active]:shadow-none dark:data-[state=active]:bg-transparent dark:data-[state=active]:border-0 transition-colors"
            >
              Outstanding Fees
            </TabsTrigger>
            <TabsTrigger 
              value="payment-method" 
              className="text-sm font-medium text-gray-600 data-[state=active]:text-gray-900 data-[state=active]:border-b-2 data-[state=active]:border-b-green-500 rounded-none px-0 py-3 border-b-2 border-transparent border-0 border-t-0 border-l-0 border-r-0 data-[state=active]:bg-transparent data-[state=active]:shadow-none dark:data-[state=active]:bg-transparent dark:data-[state=active]:border-0 transition-colors"
            >
              Payment Method
            </TabsTrigger>
            <TabsTrigger 
              value="grade-section" 
              className="text-sm font-medium text-gray-600 data-[state=active]:text-gray-900 data-[state=active]:border-b-2 data-[state=active]:border-b-green-500 rounded-none px-0 py-3 border-b-2 border-transparent border-0 border-t-0 border-l-0 border-r-0 data-[state=active]:bg-transparent data-[state=active]:shadow-none dark:data-[state=active]:bg-transparent dark:data-[state=active]:border-0 transition-colors"
            >
              Grade/Section
            </TabsTrigger>
            <TabsTrigger 
              value="monthly-revenue" 
              className="text-sm font-medium text-gray-600 data-[state=active]:text-gray-900 data-[state=active]:border-b-2 data-[state=active]:border-b-green-500 rounded-none px-0 py-3 border-b-2 border-transparent border-0 border-t-0 border-l-0 border-r-0 data-[state=active]:bg-transparent data-[state=active]:shadow-none dark:data-[state=active]:bg-transparent dark:data-[state=active]:border-0 transition-colors"
            >
              Monthly Revenue
            </TabsTrigger>
            <TabsTrigger 
              value="fee-structure" 
              className="text-sm font-medium text-gray-600 data-[state=active]:text-gray-900 data-[state=active]:border-b-2 data-[state=active]:border-b-green-500 rounded-none px-0 py-3 border-b-2 border-transparent border-0 border-t-0 border-l-0 border-r-0 data-[state=active]:bg-transparent data-[state=active]:shadow-none dark:data-[state=active]:bg-transparent dark:data-[state=active]:border-0 transition-colors"
            >
              Fee Structure
            </TabsTrigger>
            <TabsTrigger 
              value="receipt-invoice" 
              className="text-sm font-medium text-gray-600 data-[state=active]:text-gray-900 data-[state=active]:border-b-2 data-[state=active]:border-b-green-500 rounded-none px-0 py-3 border-b-2 border-transparent border-0 border-t-0 border-l-0 border-r-0 data-[state=active]:bg-transparent data-[state=active]:shadow-none dark:data-[state=active]:bg-transparent dark:data-[state=active]:border-0 transition-colors"
            >
              Receipt/Invoice
            </TabsTrigger>
            <TabsTrigger 
              value="transport" 
              className="text-sm font-medium text-gray-600 data-[state=active]:text-gray-900 data-[state=active]:border-b-2 data-[state=active]:border-b-green-500 rounded-none px-0 py-3 border-b-2 border-transparent border-0 border-t-0 border-l-0 border-r-0 data-[state=active]:bg-transparent data-[state=active]:shadow-none dark:data-[state=active]:bg-transparent dark:data-[state=active]:border-0 transition-colors"
            >
              Transport
            </TabsTrigger>
            <TabsTrigger 
              value="student-wise" 
              className="text-sm font-medium text-gray-600 data-[state=active]:text-gray-900 data-[state=active]:border-b-2 data-[state=active]:border-b-green-500 rounded-none px-0 py-3 border-b-2 border-transparent border-0 border-t-0 border-l-0 border-r-0 data-[state=active]:bg-transparent data-[state=active]:shadow-none dark:data-[state=active]:bg-transparent dark:data-[state=active]:border-0 transition-colors"
            >
              Student Wise
            </TabsTrigger>
            <TabsTrigger 
              value="discounts" 
              className="text-sm font-medium text-gray-600 data-[state=active]:text-gray-900 data-[state=active]:border-b-2 data-[state=active]:border-b-green-500 rounded-none px-0 py-3 border-b-2 border-transparent border-0 border-t-0 border-l-0 border-r-0 data-[state=active]:bg-transparent data-[state=active]:shadow-none dark:data-[state=active]:bg-transparent dark:data-[state=active]:border-0 transition-colors"
            >
              Discounts & Scholarships
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="daily-collection" className="mt-6">
          <DailyCollectionReport />
        </TabsContent>

        <TabsContent value="student-category" className="mt-6">
          <CategoryWiseCollectionReport />
        </TabsContent>

        <TabsContent value="outstanding" className="mt-6">
          <OutstandingFeesReport />
        </TabsContent>

        <TabsContent value="payment-method" className="mt-6">
          <PaymentMethodAnalysisReport />
        </TabsContent>

        <TabsContent value="grade-section" className="mt-6">
          <GradeSectionFeeSummaryReport />
        </TabsContent>

        <TabsContent value="monthly-revenue" className="mt-6">
          <MonthlyRevenueReport />
        </TabsContent>

        <TabsContent value="fee-structure" className="mt-6">
          <FeeStructureReport />
        </TabsContent>

        <TabsContent value="receipt-invoice" className="mt-6">
          <ReceiptInvoiceReport />
        </TabsContent>

        <TabsContent value="transport" className="mt-6">
          <TransportFeeReport />
        </TabsContent>

        <TabsContent value="student-wise" className="mt-6">
          <StudentWiseCollectionReport />
        </TabsContent>

        <TabsContent value="discounts" className="mt-6">
          <DiscountReport />
        </TabsContent>
      </Tabs>
    </div>
  );
}

