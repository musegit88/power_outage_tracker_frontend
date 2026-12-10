import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useSearch } from "@tanstack/react-router";
import { List, User } from "lucide-react";

import { cn } from "@/lib/utils";
import { filters } from "@/lib/constants";
import { useMapLoadingState } from "@/hooks/useMapLoadingState";
import { useUserLocation } from "@/hooks/useUserLocation";
import { useRealTimeOutages } from "@/hooks/useRealTimeOutage";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  useSidebar,
} from "@/components/ui/sidebar";
import { ModeToggle } from "@/components/mode-toggle";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import Logo from "@/components/logo";

const MarqueeStatItem = ({ children }: { children: React.ReactNode }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    const inner = innerRef.current;
    if (!container || !inner) return;

    const check = () => {
      setIsOverflowing(inner.scrollWidth > container.clientWidth);
    };

    check();
    const observer = new ResizeObserver(check);
    observer.observe(container);
    observer.observe(inner);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className="h-9 px-3 inline-flex shrink-0 items-center justify-center rounded-2xl border bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none border-border w-full overflow-hidden"
    >
      <div
        ref={innerRef}
        className={cn(
          "flex gap-8 whitespace-nowrap px-4",
          isOverflowing ? "animate-marquee" : "",
        )}
      >
        {children}
      </div>
    </div>
  );
};

const AppSidebar = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate({ from: "/live-map" });
  const search = useSearch({ strict: false });

  const { open } = useSidebar();
  const { isMapLoading } = useMapLoadingState();

  const { positions } = useUserLocation();
  const { connectionStatus, stats } = useRealTimeOutages({
    userLocation: positions
      ? { lat: positions.lat, lng: positions.lng }
      : undefined,
    enabled: !!positions,
  });

  // a function to update the filter part of the url
  const handleClick = (filter: "ACTIVE" | "INVESTIGATING" | "RESOLVED") => {
    navigate({ search: (prev) => ({ ...prev, status: filter }) });
  };

  return (
    <Sidebar className="overflow-hidden">
      <SidebarHeader className="dark:bg-slate-900 p-4">
        {open && (
          <div className="flex items-center mt-1">
            <Logo />
          </div>
        )}
      </SidebarHeader>
      <SidebarContent className="dark:bg-slate-900">
        {pathname === "/live-map" && (
          <SidebarGroup>
            <div className="flex items-center gap-2 w-full mb-2">
              <span className="text-sm text-muted-foreground px-2">Status</span>
            </div>
            <div className="flex flex-col gap-4">
              <Button
                disabled={isMapLoading}
                onClick={() =>
                  navigate({ search: (prev) => ({ ...prev, status: "ALL" }) })
                }
                className={cn(
                  "rounded-2xl border-none text-muted-foreground inline-flex items-center justify-start gap-4 py-5",
                  "hover:bg-blue-500/20 dark:hover:bg-blue-500/20",
                  search.status === "ALL" &&
                    "text-blue-500 bg-blue-500/20 dark:bg-blue-500/20 hover:text-blue-500",
                )}
                variant="ghost"
                size="lg"
              >
                <List />
                All
              </Button>
              {filters.map((filter) => (
                <Button
                  disabled={isMapLoading}
                  key={filter.id}
                  onClick={() =>
                    handleClick(
                      filter.value as "ACTIVE" | "INVESTIGATING" | "RESOLVED",
                    )
                  }
                  className={cn(
                    "rounded-2xl text-muted-foreground border-none inline-flex items-center justify-start gap-4 py-5",
                    filter.title === "Active"
                      ? "hover:bg-red-500/20 dark:hover:bg-red-500/20"
                      : filter.title === "Investigating"
                        ? "hover:bg-yellow-500/20 dark:hover:bg-yellow-500/20"
                        : "hover:bg-green-500/20 dark:hover:bg-green-500/20",
                    search.status === "ACTIVE" &&
                      filter.value === "ACTIVE" &&
                      "text-red-500 bg-red-500/20 dark:bg-red-500/20 hover:text-red-500",
                    search.status === "INVESTIGATING" &&
                      filter.value === "INVESTIGATING" &&
                      "text-yellow-500 bg-yellow-500/20 dark:bg-yellow-500/20 hover:text-yellow-500",
                    search.status === "RESOLVED" &&
                      filter.value === "RESOLVED" &&
                      "text-green-500 bg-green-500/20 dark:bg-green-500/20 hover:text-green-500",
                  )}
                  variant="ghost"
                  size="lg"
                >
                  <filter.icon />
                  {filter.title}
                </Button>
              ))}
            </div>
          </SidebarGroup>
        )}
        {stats?.activeOutages !== 0 ||
          (stats?.resolvedToday !== 0 && (
            <SidebarGroup>
              <div className="flex items-center gap-2 w-full mb-2">
                <span className="text-sm text-muted-foreground px-2">
                  Stats
                </span>
              </div>
              <div className="flex flex-col gap-2">
                {stats?.activeOutages !== 0 && (
                  <MarqueeStatItem>
                    <span>{stats?.activeOutages} Active outages</span>
                  </MarqueeStatItem>
                )}
                {stats?.resolvedToday !== 0 && (
                  <MarqueeStatItem>
                    <span>
                      {stats?.resolvedToday}{" "}
                      {stats?.resolvedToday && stats.resolvedToday > 1
                        ? "Resolved outages today"
                        : "Resolved outage today"}
                    </span>
                  </MarqueeStatItem>
                )}
              </div>
            </SidebarGroup>
          ))}
      </SidebarContent>
      <SidebarFooter className="dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <div
            className={cn(
              "w-7 h-7 inline-flex shrink-0 grow-0 items-center justify-center rounded-full border transition-all",
              connectionStatus
                ? "text-green-500 border-green-500"
                : "text-red-500 border-red-500",
            )}
            title={
              connectionStatus
                ? "Connected to live updates"
                : "Disconnected from live updates"
            }
          >
            <span
              className={cn(
                "w-2 h-2 rounded-full animate-pulse",
                connectionStatus ? "bg-green-500" : "bg-red-500",
              )}
            />
          </div>
          {stats?.onlineUsers && (
            <div
              className="h-9 px-3 inline-flex items-center justify-center gap-2 rounded-2xl border bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none border-border w-full"
              title="Users online"
            >
              <User />
              <p>
                {stats?.onlineUsers}{" "}
                {stats?.onlineUsers && stats.onlineUsers > 1
                  ? "users online"
                  : "user online"}
              </p>
            </div>
          )}
        </div>

        <Separator className="mt-2 mb-2" />
        <ModeToggle />
      </SidebarFooter>
    </Sidebar>
  );
};

export default AppSidebar;
