"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2, Users } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/feedback/page-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isApiError } from "@/lib/api/errors";
import { GENDER_LABELS, RELATION_LABELS } from "@/lib/format/labels";
import {
  useAddFamilyMemberMutation,
  useDeleteFamilyMemberMutation,
  useFamilyMembers,
} from "../api";
import {
  createFamilyMemberSchema,
  type CreateFamilyMemberFormValues,
} from "../schemas";

export function FamilyManager() {
  const { data, isLoading, isError, error, refetch } = useFamilyMembers();
  const addMutation = useAddFamilyMemberMutation();
  const deleteMutation = useDeleteFamilyMemberMutation();

  const form = useForm<CreateFamilyMemberFormValues>({
    resolver: zodResolver(createFamilyMemberSchema),
    defaultValues: {
      name: "",
      relation: "Child",
      age: 8,
      gender: "Male",
      bloodType: "",
      allergies: "",
      chronicDiseases: "",
    },
  });

  function onSubmit(values: CreateFamilyMemberFormValues) {
    addMutation.mutate(
      {
        name: values.name,
        relation: values.relation,
        age: values.age,
        gender: values.gender,
        bloodType: values.bloodType?.trim() || undefined,
        allergies: values.allergies?.trim() || undefined,
        chronicDiseases: values.chronicDiseases?.trim() || undefined,
      },
      {
        onSuccess: () => {
          toast.success("Family member added");
          form.reset({
            name: "",
            relation: "Child",
            age: 8,
            gender: "Male",
            bloodType: "",
            allergies: "",
            chronicDiseases: "",
          });
        },
        onError: (err) => {
          toast.error(
            isApiError(err) ? err.message : "Could not add family member."
          );
        },
      }
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-3">
        {isLoading ? (
          <LoadingState rows={2} label="Loading family members" />
        ) : isError ? (
          <ErrorState
            message={
              isApiError(error) ? error.message : "Could not load family members."
            }
            onRetry={() => refetch()}
          />
        ) : !data || data.length === 0 ? (
          <EmptyState
            icon={<Users className="h-6 w-6" />}
            title="No family members added"
            description="Add a child, parent, or spouse to book appointments on their behalf."
          />
        ) : (
          data.map((member) => (
            <Card key={member.id} className="border-slate-200 bg-white">
              <CardContent className="p-4 flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-slate-900">
                      {member.name}
                    </h3>
                    <Badge variant="secondary">
                      {RELATION_LABELS[member.relation]}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-600">
                    {member.age} yrs · {GENDER_LABELS[member.gender]}
                    {member.bloodType ? ` · Blood ${member.bloodType}` : ""}
                  </p>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={`Remove ${member.name}`}
                  disabled={deleteMutation.isPending}
                  onClick={() =>
                    deleteMutation.mutate(member.id, {
                      onSuccess: () => toast.success("Family member removed"),
                      onError: (err) =>
                        toast.error(
                          isApiError(err)
                            ? err.message
                            : "Could not remove family member."
                        ),
                    })
                  }
                  className="text-slate-500 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <Card className="border-slate-200 bg-white h-fit">
        <CardHeader>
          <CardTitle className="text-lg">Add Family Member</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3.5">
            <div className="space-y-1">
              <Label htmlFor="fm-name">Name</Label>
              <Input id="fm-name" {...form.register("name")} />
              {form.formState.errors.name ? (
                <p className="text-xs text-red-600">
                  {form.formState.errors.name.message}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="fm-relation">Relation</Label>
                <select
                  id="fm-relation"
                  className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  {...form.register("relation")}
                >
                  <option value="Child">Child</option>
                  <option value="Parent">Parent</option>
                  <option value="Spouse">Spouse</option>
                  <option value="Sibling">Sibling</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="fm-gender">Gender</Label>
                <select
                  id="fm-gender"
                  className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  {...form.register("gender")}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="fm-age">Age</Label>
                <Input
                  id="fm-age"
                  type="number"
                  min={0}
                  max={120}
                  {...form.register("age", { valueAsNumber: true })}
                />
                {form.formState.errors.age ? (
                  <p className="text-xs text-red-600">
                    {form.formState.errors.age.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1">
                <Label htmlFor="fm-blood">Blood type</Label>
                <Input
                  id="fm-blood"
                  placeholder="O+"
                  {...form.register("bloodType")}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="fm-allergies">Allergies (optional)</Label>
              <Input id="fm-allergies" {...form.register("allergies")} />
            </div>

            <Button
              type="submit"
              disabled={addMutation.isPending}
              className="w-full bg-teal-600 text-white hover:bg-teal-700"
            >
              {addMutation.isPending ? "Adding..." : "Add Family Member"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
