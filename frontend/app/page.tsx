"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getIncidents, type Incident } from "@/lib/api";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

function SeverityBadge({ severity }: { severity: Incident["severity"] }) {
  const styles = {
    critical: "bg-red-100 text-red-700 border-red-200",
    high: "bg-amber-100 text-amber-700 border-amber-200",
    medium: "bg-yellow-100 text-yellow-700 border-yellow-200",
    low: "bg-green-100 text-green-700 border-green-200",
  };
  return (
    <Badge variant="outline" className={styles[severity]}>
      {severity}
    </Badge>
  );
}

function StatusBadge({ status }: { status: Incident["status"] }) {
  const styles = {
    active: "bg-blue-100 text-blue-700 border-blue-200",
    resolved: "bg-green-100 text-green-700 border-green-200",
    escalated: "bg-red-100 text-red-700 border-red-200",
  };
  return (
    <Badge variant="outline" className={styles[status]}>
      {status}
    </Badge>
  );
}

function formatTime(ts: string) {
  return new Date(ts).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function IncidentsPage() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getIncidents().then((data) => {
      setIncidents(data);
      setLoading(false);
    });
  }, []);

  if (loading) return <p className="text-muted-foreground p-6">Loading...</p>;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Incidents</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {incidents.length} incident{incidents.length !== 1 ? "s" : ""} total
        </p>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40">
              <TableHead>Alert</TableHead>
              <TableHead>Service</TableHead>
              <TableHead>Severity</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Time</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {incidents.map((incident, index) => (
              <TableRow
                key={index}
                className="cursor-pointer hover:bg-muted/30 transition-colors"
              >
                <TableCell className="font-medium">
                  <Link
                    href={`/incidents/${incident.id}`}
                    className="block w-full hover:underline"
                  >
                    {incident.alert_name}
                  </Link>
                </TableCell>
                <TableCell className="text-muted-foreground font-mono text-sm">
                  {incident.service}
                </TableCell>
                <TableCell>
                  <SeverityBadge severity={incident.severity} />
                </TableCell>
                <TableCell>
                  <StatusBadge status={incident.status} />
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {formatTime(incident.timestamp)}
                </TableCell>
              </TableRow>
            ))}
            {incidents.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="text-center py-12 text-muted-foreground"
                >
                  No incidents yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
