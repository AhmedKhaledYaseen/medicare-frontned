"use client";

import { BellOff, Check, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/feedback/page-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { isApiError } from "@/lib/api/errors";
import { formatDisplayDateTime } from "@/lib/format/dates";
import {
  useDeleteNotification,
  useNotifications,
  useMarkNotificationRead,
} from "../api";

export function NotificationsList() {
  const { data, isLoading, isError, error, refetch } = useNotifications();
  const markRead = useMarkNotificationRead();
  const remove = useDeleteNotification();

  if (isLoading) return <LoadingState rows={4} label="Loading notifications" />;
  if (isError) {
    return (
      <ErrorState
        message={
          isApiError(error) ? error.message : "Could not load notifications."
        }
        onRetry={() => refetch()}
      />
    );
  }

  if (!data || data.length === 0) {
    return (
      <EmptyState
        icon={<BellOff className="h-6 w-6" />}
        title="No notifications yet"
        description="Updates about bookings, queue turns, and consultations appear here."
      />
    );
  }

  return (
    <div className="space-y-3">
      {data.map((item) => (
        <Card
          key={item.id}
          className={
            item.isRead
              ? "border-slate-200 bg-white"
              : "border-teal-200 bg-teal-50/40"
          }
        >
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  {item.title}
                </h3>
                {!item.isRead ? (
                  <Badge className="bg-teal-600 text-white hover:bg-teal-600">
                    New
                  </Badge>
                ) : null}
              </div>
              <p className="text-sm text-slate-700">{item.message}</p>
              <p className="text-xs text-slate-500">
                {formatDisplayDateTime(item.createdAt)}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {!item.isRead ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={markRead.isPending}
                  onClick={() =>
                    markRead.mutate(item.id, {
                      onError: (err) =>
                        toast.error(
                          isApiError(err)
                            ? err.message
                            : "Could not mark as read"
                        ),
                    })
                  }
                  className="gap-1.5"
                >
                  <Check className="h-3.5 w-3.5" />
                  Mark as read
                </Button>
              ) : null}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={`Delete ${item.title}`}
                disabled={remove.isPending}
                onClick={() =>
                  remove.mutate(item.id, {
                    onSuccess: () => toast.success("Notification removed"),
                    onError: (err) =>
                      toast.error(
                        isApiError(err)
                          ? err.message
                          : "Could not delete notification"
                      ),
                  })
                }
                className="text-slate-500 hover:text-red-600 gap-1"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
