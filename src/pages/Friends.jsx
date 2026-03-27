import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Users, UserPlus, Check, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function FriendsPage() {
  const [user, setUser] = useState(null);
  const [searchEmail, setSearchEmail] = useState("");
  const queryClient = useQueryClient();

  React.useEffect(() => { base44.auth.me().then(setUser).catch(() => {}); }, []);

  const { data: pendingRequests = [] } = useQuery({
    queryKey: ['friendRequests', user?.email],
    queryFn: () => user ? base44.entities.FriendRequest.filter({ to_user_email: user.email, status: 'pending' }) : [],
    enabled: !!user, refetchInterval: 5000,
  });

  const { data: acceptedFriends = [] } = useQuery({
    queryKey: ['friends', user?.email],
    queryFn: async () => {
      if (!user) return [];
      const sent = await base44.entities.FriendRequest.filter({ from_user_email: user.email, status: 'accepted' });
      const received = await base44.entities.FriendRequest.filter({ to_user_email: user.email, status: 'accepted' });
      return [...sent, ...received];
    },
    enabled: !!user,
  });

  const sendRequestMutation = useMutation({
    mutationFn: async (email) => {
      const targetUser = await base44.entities.User.filter({ email });
      if (targetUser.length === 0) throw new Error("User not found");
      return base44.entities.FriendRequest.create({
        from_user_email: user.email, from_user_name: user.full_name,
        to_user_email: email, to_user_name: targetUser[0].full_name, status: 'pending',
      });
    },
    onSuccess: () => { queryClient.invalidateQueries(['sentRequests']); setSearchEmail(""); },
  });

  const acceptRequestMutation = useMutation({
    mutationFn: (id) => base44.entities.FriendRequest.update(id, { status: 'accepted' }),
    onSuccess: () => { queryClient.invalidateQueries(['friendRequests']); queryClient.invalidateQueries(['friends']); },
  });

  const rejectRequestMutation = useMutation({
    mutationFn: (id) => base44.entities.FriendRequest.update(id, { status: 'rejected' }),
    onSuccess: () => queryClient.invalidateQueries(['friendRequests']),
  });

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-5xl font-bold text-white mb-2 bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">Friends</h1>
          <p className="text-gray-400 text-lg">Connect and play with your gaming buddies!</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <Card className="bg-slate-800/50 border-purple-500/20 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2"><UserPlus className="w-5 h-5" />Add Friend</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Input placeholder="Enter email address..." value={searchEmail} onChange={(e) => setSearchEmail(e.target.value)}
                className="bg-slate-900/50 border-purple-500/30 text-white" />
              <Button onClick={() => sendRequestMutation.mutate(searchEmail)} disabled={!searchEmail || sendRequestMutation.isPending}
                className="w-full bg-gradient-to-r from-purple-500 to-pink-500">
                <UserPlus className="w-4 h-4 mr-2" />Send Request
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-purple-500/20 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-yellow-500" />Friend Requests
                {pendingRequests.length > 0 && <Badge className="bg-red-500">{pendingRequests.length}</Badge>}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {pendingRequests.map((req) => (
                <div key={req.id} className="p-3 bg-slate-900/50 rounded-lg">
                  <p className="text-white font-medium mb-2">{req.from_user_name}</p>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => acceptRequestMutation.mutate(req.id)}
                      className="flex-1 bg-green-600 hover:bg-green-700"><Check className="w-4 h-4" /></Button>
                    <Button size="sm" variant="outline" onClick={() => rejectRequestMutation.mutate(req.id)}
                      className="flex-1 border-red-500/30 text-red-400"><X className="w-4 h-4" /></Button>
                  </div>
                </div>
              ))}
              {pendingRequests.length === 0 && <p className="text-gray-500 text-center py-4">No pending requests</p>}
            </CardContent>
          </Card>

          <Card className="bg-slate-800/50 border-purple-500/20 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2"><Users className="w-5 h-5" />Your Friends ({acceptedFriends.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {acceptedFriends.map((friend) => (
                <div key={friend.id} className="p-3 bg-slate-900/50 rounded-lg">
                  <p className="text-white font-medium">{friend.from_user_email === user?.email ? friend.to_user_name : friend.from_user_name}</p>
                </div>
              ))}
              {acceptedFriends.length === 0 && <p className="text-gray-500 text-center py-4">No friends yet. Send a request!</p>}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
