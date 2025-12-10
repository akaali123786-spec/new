"use server";

import { db } from "@/lib/db";
import { getAuthOrRedirect } from "@/features/auth/queries/get-auth-or-redirect";
import { getActiveAcademicYear } from "@/features/admin/academic-year/queries/get-active-academic-year";

export interface TransportFeeReportItem {
  studentId: string;
  studentName: string;
  grade: string;
  section: string | null;
  routeName: string;
  routeNumber: string;
  stopName: string;
  feeAmount: number;
  paidAmount: number;
  balance: number;
  paymentHistory: Array<{
    date: string;
    amount: number;
    method: string;
  }>;
}

export async function getTransportFeeReport(
  routeId?: string,
  fromDate?: Date,
  toDate?: Date,
  academicYearId?: string
) {
  await getAuthOrRedirect();
  const academicYear = academicYearId
    ? await db.academicYear.findUnique({ where: { id: academicYearId } })
    : await getActiveAcademicYear();

  if (!academicYear) {
    throw new Error("Academic year not found");
  }

  const where: any = {
    academicYearId: academicYear.id,
    category: "Transport_Fees",
    student: {
      status: "ACTIVE",
      ...(routeId && { transportRouteId: routeId }),
    },
  };

  const fees = await db.fee.findMany({
    where,
    include: {
      student: {
        include: {
          grade: { select: { name: true } },
          gradeSection: { select: { section: true } },
          transportRoute: {
            include: {
              stops: true,
            },
          },
          transportRouteStop: true,
        },
      },
      paymentTransactions: {
        where: {
          status: "Paid",
          ...(fromDate || toDate
            ? {
                transactionDate: {
                  ...(fromDate && { gte: fromDate }),
                  ...(toDate && { lte: toDate }),
                },
              }
            : {}),
        },
        orderBy: { transactionDate: "desc" },
      },
    },
  });

  return fees.map((fee) => {
    const route = fee.student.transportRoute;
    const stop = fee.student.transportRouteStop;

    return {
      studentId: fee.student.id,
      studentName: `${fee.student.firstName} ${fee.student.lastName}`,
      grade: fee.student.grade?.name || "N/A",
      section: fee.student.gradeSection?.section || null,
      routeName: route?.name || "N/A",
      routeNumber: route?.routeNumber || "N/A",
      stopName: stop?.stopName || "N/A",
      feeAmount: Number(fee.amount),
      paidAmount: Number(fee.paidAmount),
      balance: Number(fee.amount) - Number(fee.paidAmount),
      paymentHistory: fee.paymentTransactions.map((t) => ({
        date: t.transactionDate.toISOString().split("T")[0],
        amount: Number(t.amount),
        method: t.method,
      })),
    };
  });
}

