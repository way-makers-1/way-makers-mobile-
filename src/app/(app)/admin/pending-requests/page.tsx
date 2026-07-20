"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useI18n } from "@/components/providers/I18nProvider";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { sound } from "@/lib/utils/sound";
import Link from "next/link";
import { AccessibleSelect } from "@/components/ui/AccessibleSelect";

interface PendingUser {
  id: string;
  email: string;
  full_name: string;
  role: string;
  created_at: string;
}

export default function PendingRequestsPage() {
  const { user } = useAuth();
  

  const [applications, setApplications] = useState<PendingUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  

  // Load applications
  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/applications");
      const data = await res.json();
      if (res.ok) {
        setApplications(data.applications || []);
      } else {
        setError(data.error || "Failed to load pending requests");
      }
    } catch {
      // Fallback: check localStorage in mock mode
      const appsStr = window.localStorage.getItem("wm_db_applications");
      if (appsStr) {
        setApplications(JSON.parse(appsStr));
      } else {
        setError("Database connection failed");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "admin" || user?.role === "owner") {
      loadApplications();
    }
  }, [user, loadApplications]);

  // Handle Approve
  const handleApprove = async (id: string, name: string) => {
    try {
      const res = await fetch("/api/admin/applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });

      const data = await res.json();
      if (res.ok) {
        sound.playSuccess?.();
        // Remove from UI list
        setApplications((prev) => prev.filter((app) => app.id !== id));
        
        // Also update local storage if mock mode
        const appsStr = window.localStorage.getItem("wm_db_applications");
        if (appsStr) {
          const apps = JSON.parse(appsStr).filter((app: any) => app.id !== id);
          window.localStorage.setItem("wm_db_applications", JSON.stringify(apps));
        }
        
        // Update user state in mock db users
        const dbUsersStr = window.localStorage.getItem("wm_db_users");
        if (dbUsersStr) {
          const dbUsers = JSON.parse(dbUsersStr).map((u: any) => {
            if (u.id === id) return { ...u, approved: true };
            return u;
          });
          window.localStorage.setItem("wm_db_users", JSON.stringify(dbUsers));
        }

        alert(`Account for member ${name} activated successfully!`);
      } else {
        alert(data.error || "Failed to approve request");
      }
    } catch {
      // Local fallback
      setApplications((prev) => prev.filter((app) => app.id !== id));
      const appsStr = window.localStorage.getItem("wm_db_applications");
      if (appsStr) {
        const apps = JSON.parse(appsStr).filter((app: any) => app.id !== id);
        window.localStorage.setItem("wm_db_applications", JSON.stringify(apps));
      }
      const dbUsersStr = window.localStorage.getItem("wm_db_users");
      if (dbUsersStr) {
        const dbUsers = JSON.parse(dbUsersStr).map((u: any) => {
          if (u.id === id) return { ...u, approved: true };
          return u;
        });
        window.localStorage.setItem("wm_db_users", JSON.stringify(dbUsers));
      }
      sound.playSuccess?.();
      alert(`Simulated Mode: Account for member ${name} activated successfully!`);
    }
  };

  // Handle Reject
  const handleReject = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to reject and delete the request from ${name}?`)) {
      return;
    }

    try {
      const res = await fetch("/api/admin/applications", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });

      const data = await res.json();
      if (res.ok) {
        setApplications((prev) => prev.filter((app) => app.id !== id));
        const appsStr = window.localStorage.getItem("wm_db_applications");
        if (appsStr) {
          const apps = JSON.parse(appsStr).filter((app: any) => app.id !== id);
          window.localStorage.setItem("wm_db_applications", JSON.stringify(apps));
        }
        const dbUsersStr = window.localStorage.getItem("wm_db_users");
        if (dbUsersStr) {
          const dbUsers = JSON.parse(dbUsersStr).filter((u: any) => u.id !== id);
          window.localStorage.setItem("wm_db_users", JSON.stringify(dbUsers));
        }
        alert("Request rejected and deleted successfully.");
      } else {
        alert(data.error || "Failed to reject request");
      }
    } catch {
      // Local fallback
      setApplications((prev) => prev.filter((app) => app.id !== id));
      const appsStr = window.localStorage.getItem("wm_db_applications");
      if (appsStr) {
        const apps = JSON.parse(appsStr).filter((app: any) => app.id !== id);
        window.localStorage.setItem("wm_db_applications", JSON.stringify(apps));
      }
      const dbUsersStr = window.localStorage.getItem("wm_db_users");
      if (dbUsersStr) {
        const dbUsers = JSON.parse(dbUsersStr).filter((u: any) => u.id !== id);
        window.localStorage.setItem("wm_db_users", JSON.stringify(dbUsers));
      }
      alert("Simulated Mode: Request rejected and deleted successfully.");
    }
  };

  // Guard Clause
  if (user?.role !== "admin" && user?.role !== "owner") {
    return (
      <div className="flex h-[400px] flex-col items-center justify-center space-y-4">
        <p className="text-danger font-semibold">{"You are not authorized to view this page"}</p>
        <Link href="/">
          <Button>{"Back to Dashboard"}</Button>
        </Link>
      </div>
    );
  }

  // Filter & Sort Logic
  const filteredApps = applications
    .filter((app) => {
      const q = search.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (app.full_name || "").toLowerCase().includes(q) ||
        (app.email || "").toLowerCase().includes(q);
      const matchesRole = roleFilter === "all" || app.role === roleFilter;
      return matchesSearch && matchesRole;
    })
    .sort((a, b) => {
      const dateA = new Date(a.created_at || Date.now()).getTime();
      const dateB = new Date(b.created_at || Date.now()).getTime();
      return sortOrder === "desc" ? dateB - dateA : dateA - dateB;
    });

  // Pagination Logic
  const totalItems = filteredApps.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const paginatedApps = filteredApps.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  // Statistics
  const totalPending = applications.length;
  const memberRequests = applications.filter((a) => a.role === "member").length;
  const leadRequests = applications.filter((a) => a.role === "team_lead").length;

  return (
    <div className="space-y-6 text-start">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">
            {"Pending Membership Requests"}
          </h1>
          <p className="text-xs text-ink-muted mt-1">
            {"Review and approve new member accounts before giving access."}
          </p>
        </div>
        <Link href="/admin">
          <Button variant="outline" size="sm">
            {"Back to Admin Center"}
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-4 border-l-4 border-l-brand">
          <div className="text-xs text-ink-subtle uppercase font-semibold">{"Total Pending"}</div>
          <div className="text-2xl font-bold text-ink mt-1 font-mono">{totalPending}</div>
        </Card>
        <Card className="p-4 border-l-4 border-l-success">
          <div className="text-xs text-ink-subtle uppercase font-semibold">{"Member Requests"}</div>
          <div className="text-2xl font-bold text-success mt-1 font-mono">{memberRequests}</div>
        </Card>
        <Card className="p-4 border-l-4 border-l-warning">
          <div className="text-xs text-ink-subtle uppercase font-semibold">{"Team Lead Requests"}</div>
          <div className="text-2xl font-bold text-warning mt-1 font-mono">{leadRequests}</div>
        </Card>
      </div>

      {/* Main Content Area */}
      <Card>
        <CardHeader
          title={"Review Verification Queue"}
          description={"List of all registration requests waiting for action."}
        />
        <CardBody className="space-y-4">
          {/* Controls Bar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-xs">
            <input
              type="search"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
              placeholder={"Search candidate name or email..."}
              className="w-full max-w-xs rounded-lg border border-surface-border bg-surface py-2 px-3 text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-1 focus:ring-brand"
            />
            
            <div className="flex flex-wrap gap-2 items-center">
              <AccessibleSelect
                aria-label="Filter Roles"
                value={roleFilter}
                onChange={(val) => { setRoleFilter(val); setCurrentPage(1); }}
                options={[
                  { value: "all", label: "All Roles" },
                  { value: "member", label: "Member" },
                  { value: "team_lead", label: "Team Lead" },
                  { value: "admin", label: "Admin" }
                ]}
              />

              <AccessibleSelect
                aria-label="Sort Order"
                value={sortOrder}
                onChange={(val) => { setSortOrder(val); setCurrentPage(1); }}
                options={[
                  { value: "desc", label: "Newest First" },
                  { value: "asc", label: "Oldest First" }
                ]}
              />

              <Button onClick={loadApplications} size="sm" variant="outline">
                [SYNC] {"Refresh"}
              </Button>
            </div>
          </div>

          {/* Table Container */}
          {loading ? (
            <p className="text-center py-10 text-ink-muted">{"Loading pending queue..."}</p>
          ) : error ? (
            <p className="text-center py-10 text-danger">{error}</p>
          ) : paginatedApps.length === 0 ? (
            <p className="text-center py-10 text-ink-subtle italic">{"No pending requests match the criteria."}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-ink-muted">
                <thead>
                  <tr className="border-b border-surface-border text-start">
                    <th className="py-2.5 text-start font-semibold">{"Full Name"}</th>
                    <th className="py-2.5 text-start font-semibold">{"Email Address"}</th>
                    <th className="py-2.5 text-center font-semibold">{"Requested Role"}</th>
                    <th className="py-2.5 text-center font-semibold">{"Request Date"}</th>
                    <th className="py-2.5 text-end font-semibold">{"Actions"}</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedApps.map((app) => (
                    <tr key={app.id} className="border-b border-surface-border/50 hover:bg-surface-subtle/20 transition-colors">
                      <td className="py-3 text-start font-semibold text-ink flex items-center gap-2">
                        <div className="h-8 w-8 rounded-full bg-brand/10 text-brand flex items-center justify-center font-bold text-xs">
                          {app.full_name?.charAt(0) || "U"}
                        </div>
                        <span>{app.full_name}</span>
                      </td>
                      <td className="py-3 text-start font-mono text-xs">{app.email}</td>
                      <td className="py-3 text-center">
                        <Badge tone={app.role === "admin" ? "warning" : app.role === "team_lead" ? "info" : "success"} className="text-[10px]">
                          {app.role === "admin" ? "Admin" : app.role === "team_lead" ? "Team Lead" : "Member"}
                        </Badge>
                      </td>
                      <td className="py-3 text-center text-xs font-mono text-ink-subtle">
                        {new Date(app.created_at || Date.now()).toLocaleString("en-US")}
                      </td>
                      <td className="py-3 text-end">
                        <div className="flex gap-2 justify-end">
                          <Button
                            onClick={() => handleApprove(app.id, app.full_name)}
                            size="sm"
                            className="bg-success text-success-fg hover:bg-success/90 py-1.5 px-3 text-[11px] font-bold"
                          >
                            [OK] {"Approve"}
                          </Button>
                          <Button
                            onClick={() => handleReject(app.id, app.full_name)}
                            size="sm"
                            variant="outline"
                            className="border-danger/30 text-danger hover:bg-danger/5 py-1.5 px-3 text-[11px] font-bold"
                          >
                            [X] {"Reject"}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-surface-border/50 pt-4 text-xs font-semibold">
              <span className="text-ink-subtle">
                {`Page ${currentPage} of ${totalPages}`} ({totalItems} {"requests"})
              </span>
              <div className="flex gap-2">
                <Button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  size="sm"
                  variant="outline"
                >
                  {"Prev"}
                </Button>
                <Button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  size="sm"
                  variant="outline"
                >
                  {"Next"}
                </Button>
              </div>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
