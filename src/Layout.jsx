import React from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Gamepad2, Video, Users, Flame, MessageCircle, Trophy, User, Home } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";

export default function Layout({ children, currentPageName }) {
  const location = useLocation();
  const [user, setUser] = React.useState(null);

  React.useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: pendingRequests = [] } = useQuery({
    queryKey: ['friendRequests', user?.email],
    queryFn: () => user ? base44.entities.FriendRequest.filter({
      to_user_email: user.email,
      status: 'pending'
    }) : [],
    enabled: !!user,
    refetchInterval: 5000,
  });

  const navigationItems = [
    { title: "Home", url: createPageUrl("Home"), icon: Home },
    { title: "Games", url: createPageUrl("Games"), icon: Gamepad2 },
    { title: "Videos", url: createPageUrl("Videos"), icon: Video },
    { title: "Community", url: createPageUrl("Community"), icon: Flame },
    { title: "Friends", url: createPageUrl("Friends"), icon: Users, badge: pendingRequests.length },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <style>{`
        :root {
          --glow-primary: rgba(168, 85, 247, 0.4);
          --glow-secondary: rgba(59, 130, 246, 0.4);
        }
        .nav-glow { box-shadow: 0 0 20px var(--glow-primary); }
        .card-glow:hover { box-shadow: 0 0 30px var(--glow-secondary); }
      `}</style>

      <div className="flex">
        <aside className="fixed left-0 top-0 h-screen w-20 bg-slate-950/50 backdrop-blur-xl border-r border-purple-500/20 z-50">
          <div className="flex flex-col items-center py-6 space-y-8">
            <Link to={createPageUrl("Home")}>
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-blue-500 rounded-xl flex items-center justify-center nav-glow cursor-pointer hover:scale-110 transition-transform">
                <Trophy className="w-7 h-7 text-white" />
              </div>
            </Link>

            <nav className="flex flex-col space-y-4">
              {navigationItems.map((item) => {
                const isActive = location.pathname === item.url;
                return (
                  <Link key={item.title} to={item.url} className="relative group">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 ${
                      isActive
                        ? "bg-gradient-to-br from-purple-500 to-blue-500 nav-glow"
                        : "bg-slate-800/50 hover:bg-slate-700/50"
                    }`}>
                      <item.icon className="w-5 h-5 text-white" />
                      {item.badge > 0 && (
                        <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full text-xs text-white flex items-center justify-center">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <div className="absolute left-full ml-4 px-3 py-1 bg-slate-800 rounded-lg text-sm text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                      {item.title}
                    </div>
                  </Link>
                );
              })}
            </nav>

            <div className="mt-auto space-y-4">
              <Link to={createPageUrl("Chat")} className="relative group">
                <div className="w-12 h-12 rounded-xl bg-slate-800/50 hover:bg-slate-700/50 flex items-center justify-center transition-all duration-300">
                  <MessageCircle className="w-5 h-5 text-white" />
                </div>
                <div className="absolute left-full ml-4 px-3 py-1 bg-slate-800 rounded-lg text-sm text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                  Chat
                </div>
              </Link>

              {user && (
                <Link to={createPageUrl("Profile")} className="relative group">
                  {user.avatar_url ? (
                    <img src={user.avatar_url} alt={user.full_name}
                      className="w-12 h-12 rounded-xl object-cover border-2 border-purple-500/30 hover:border-purple-500 transition-colors cursor-pointer" />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center text-white font-bold cursor-pointer hover:scale-105 transition-transform">
                      {user.full_name?.[0]?.toUpperCase() || <User className="w-5 h-5" />}
                    </div>
                  )}
                  <div className="absolute left-full ml-4 px-3 py-1 bg-slate-800 rounded-lg text-sm text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                    Profile
                  </div>
                </Link>
              )}
            </div>
          </div>
        </aside>

        <main className="flex-1 ml-20">
          {children}
        </main>
      </div>
    </div>
  );
}
