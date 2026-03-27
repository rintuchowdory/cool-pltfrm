import React from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Trophy, Gamepad2, Users, Video, Flame } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function HomePage() {
  const [user, setUser] = React.useState(null);

  React.useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: topScores = [] } = useQuery({
    queryKey: ['topScores'],
    queryFn: () => base44.entities.GameScore.list('-score', 5),
  });

  const stats = [
    { icon: Gamepad2, label: "Games Available", value: "3", color: "text-purple-400" },
    { icon: Trophy, label: "Leaderboard", value: "Global", color: "text-yellow-400" },
    { icon: Users, label: "Friends System", value: "Connect", color: "text-blue-400" },
    { icon: Flame, label: "Community", value: "Moments", color: "text-orange-400" },
  ];

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-10">
          <h1 className="text-6xl font-bold text-white mb-3 bg-gradient-to-r from-purple-400 via-pink-400 to-blue-400 bg-clip-text text-transparent">
            {user ? `Welcome back, ${user.full_name?.split(' ')[0]}! 👋` : "Welcome to Cool PltFrm! 🎮"}
          </h1>
          <p className="text-gray-400 text-xl">Your gaming social platform — play, share, connect.</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          {stats.map((stat) => (
            <Card key={stat.label} className="bg-slate-800/50 border-purple-500/20 backdrop-blur-sm text-center p-4">
              <stat.icon className={`w-8 h-8 mx-auto mb-2 ${stat.color}`} />
              <div className={`text-2xl font-bold ${stat.color}`}>{stat.value}</div>
              <div className="text-gray-400 text-sm">{stat.label}</div>
            </Card>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <Card className="bg-slate-800/50 border-purple-500/20 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Trophy className="w-5 h-5 text-yellow-500" /> Top Scores
              </CardTitle>
            </CardHeader>
            <CardContent>
              {topScores.length === 0 ? (
                <p className="text-gray-500 text-center py-4">No scores yet. Play a game!</p>
              ) : (
                <div className="space-y-2">
                  {topScores.map((score, i) => (
                    <div key={score.id} className="flex items-center justify-between p-2 bg-slate-900/50 rounded-lg">
                      <div className="flex items-center gap-2">
                        <span className={`font-bold ${i === 0 ? "text-yellow-500" : i === 1 ? "text-gray-300" : "text-amber-600"}`}>#{i + 1}</span>
                        <div>
                          <p className="text-white text-sm font-medium">{score.player_name}</p>
                          <p className="text-gray-400 text-xs">{score.game_name}</p>
                        </div>
                      </div>
                      <span className="text-purple-400 font-bold">{score.score}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-purple-500/20 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-white">Quick Links</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                { to: "Games", label: "🎮 Play Games", color: "from-purple-500 to-blue-500" },
                { to: "Community", label: "🔥 Community Moments", color: "from-orange-500 to-red-500" },
                { to: "Videos", label: "📹 Gaming Videos", color: "from-pink-500 to-rose-500" },
                { to: "Friends", label: "👥 Find Friends", color: "from-green-500 to-teal-500" },
              ].map((link) => (
                <Link key={link.to} to={createPageUrl(link.to)}>
                  <div className={`w-full p-3 rounded-lg bg-gradient-to-r ${link.color} text-white font-medium text-center hover:opacity-90 transition-opacity cursor-pointer`}>
                    {link.label}
                  </div>
                </Link>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
