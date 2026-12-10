import {
  Activity,
  ArrowRight,
  CalendarCheck,
  FileCheck2,
  MapPin,
  Star,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DemoLoginButtons } from "@/features/auth/components/demo-login-buttons";
import type { DoctorListItemDto } from "@/lib/api/types";
import { formatMoney } from "@/lib/format/money";
import { backendFetch } from "@/lib/server/backend";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const [popularRes, specsRes] = await Promise.all([
    backendFetch<DoctorListItemDto[]>("/api/doctor/popular?pageSize=6"),
    backendFetch<string[]>("/api/doctor/specializations"),
  ]);

  const popularDoctors = popularRes.ok && popularRes.body?.data ? popularRes.body.data : [];
  const specializations = specsRes.ok && specsRes.body?.data ? specsRes.body.data : [];

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6 sm:py-14">
      <section className="rounded-2xl border border-teal-100 bg-gradient-to-br from-white via-teal-50/40 to-slate-50 p-6 shadow-xs sm:p-10">
        <div className="max-w-3xl space-y-5">
          <Badge className="bg-teal-100 text-teal-800 hover:bg-teal-100">
            Interactive Clinical Loop · Patient + Doctor
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Book verified doctors, track your queue live, and keep every visit record.
          </h1>
          <p className="text-base text-slate-600 sm:text-lg">
            Jump straight into the live portfolio workflow with one click—no sign-up needed—or browse available specialists below.
          </p>
          <div className="pt-1 flex flex-col gap-3 sm:flex-row sm:items-center">
            <DemoLoginButtons />
            <Link
              href="/doctors"
              className={cn(
                buttonVariants({ variant: "ghost", size: "lg" }),
                "gap-1.5 text-slate-700"
              )}
            >
              Browse Doctors
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card className="border-slate-200/80 bg-white">
            <CardContent className="p-4 flex items-start gap-3">
              <div className="rounded-lg bg-teal-50 p-2 text-teal-700">
                <CalendarCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  1. Patient Books a Slot
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  Pick a specialist, choose a clinic-local slot, and receive a live queue number.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200/80 bg-white">
            <CardContent className="p-4 flex items-start gap-3">
              <div className="rounded-lg bg-teal-50 p-2 text-teal-700">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  2. Live Queue Sync
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  Doctor calls next in queue while the patient tracker updates wait position every 10s.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200/80 bg-white">
            <CardContent className="p-4 flex items-start gap-3">
              <div className="rounded-lg bg-teal-50 p-2 text-teal-700">
                <FileCheck2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  3. Record &amp; Prescription
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  Doctor completes the consultation and the prescription lands immediately in patient records.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {specializations.length > 0 ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-slate-900">
              Specializations
            </h2>
            <Link
              href="/doctors"
              className="text-sm font-medium text-teal-700 hover:underline"
            >
              View all doctors
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {specializations.map((spec) => (
              <Link
                key={spec}
                href={`/doctors?specialization=${encodeURIComponent(spec)}`}
                className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
              >
                {spec}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Popular Doctors
            </h2>
            <p className="text-sm text-slate-600">
              Top-rated specialists ready for online booking.
            </p>
          </div>
          <Link
            href="/doctors"
            className="text-sm font-medium text-teal-700 hover:underline"
          >
            Search directory
          </Link>
        </div>

        {popularDoctors.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {popularDoctors.map((doc) => (
              <Card
                key={doc.id}
                className="border-slate-200 bg-white transition-shadow hover:shadow-md"
              >
                <CardContent className="p-5 flex flex-col justify-between gap-4 h-full">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-slate-900">
                          {doc.fullName}
                        </h3>
                        <p className="text-sm text-teal-700">
                          {doc.specialization}
                        </p>
                      </div>
                      <Badge variant="secondary" className="gap-1 shrink-0">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {doc.averageRating.toFixed(1)}
                      </Badge>
                    </div>
                    {doc.clinicName ? (
                      <p className="flex items-center gap-1.5 text-xs text-slate-500">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        {doc.clinicName}
                        {doc.clinicArea ? ` · ${doc.clinicArea}` : ""}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="text-sm font-semibold text-slate-900">
                      {formatMoney(doc.consultationFee)}
                    </span>
                    <Link
                      href={`/doctors/${doc.id}`}
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                    >
                      View slots
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="border-dashed border-slate-300 bg-white">
            <CardContent className="p-8 text-center space-y-2">
              <p className="text-sm font-medium text-slate-800">
                Start the local Medicare API on port 5002 with demo seeding to load doctors.
              </p>
              <p className="text-xs text-slate-500">
                Public doctor listings will appear here automatically once the backend is running.
              </p>
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  );
}
