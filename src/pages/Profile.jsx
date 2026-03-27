import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trophy, User, LogOut } from "lucide-react";

export default function ProfilePage() {
  const [user, setUser] = useState(null);

  React.useEffect(() => { base44.auth.me().then(setUser).catch(() => {}); }, []);

  const { data: myScores = [] } = useQuery({
    queryKey: ['myScores', user?.email],
    queryFn: () => base44.entities.GameScore.filter({ player_email: user.email }, '-score', 20),
    enabled: !!user,
  });

  const handleLogout = async () => {
    await base44.auth.logout();
    window.location.href = '/';
  };

  if (!user) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-white text-xl">Please log in to view your profile.</div>
    </div>
  );

  const bestScores = {};
  myScores.forEach(s => { if (!bestScores[s.game_name] || s.score > bestScores[s.game_name]) bestScores[s.game_name] = s.score; });

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-5xl font-bold text-white mb-2 bg-gradient-to-r from-green-400 to-teal-400 bg-clip-text text-transparent">Profile</h1>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <Card className="bg-slate-800/50 border-purple-500/20 backdrop-blur-sm">
            <CardHeader><CardTitle className="text-white flex items-center gap-2"><User className="w-5 h-5" />Your Info</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center text-white text-3xl font-bold mx-auto">
                {user.full_name?.[0]?.toUpperCase()}
              </div>
              <div className="text-center">
                <p className="text-white text-xl font-bold">{user.full_name}</p>
                <p className="text-gray-400">{user.email}</p>
              </div>
              <Button onClick={handleLogout} variant="outline" className="w-full border-red-500/30 text-red-400 hover:bg-red-900/20">
                <LogOut className="w-4 h-4 mr-2" />Log Out
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-purple-500/20 backdrop-blur-sm">
            <CardHeader><CardTitle className="text-white flex items-center gap-2"><Trophy className="w-5 h-5 text-yellow-500" />Best Scores</CardTitle></CardHeader>
            <CardContent>
              {Object.keys(bestScores).length === 0 ? (
                <p className="text-gray-500 text-center py-8">No scores yet. Play a game!</p>
              ) : (
                <div className="space-y-3">
                  {Object.entries(bestScores).map(([game, score]) => (
                    <div key={game} className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg">
                      <p className="text-white font-medium">{game}</p>
                      <span className="text-yellow-400 font-bold text-lg">{score}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
