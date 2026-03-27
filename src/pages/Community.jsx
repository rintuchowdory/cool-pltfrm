import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Flame, Upload, Heart, Trophy, MessageCircle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import CommentSection from "@/components/shared/CommentSection";
import { Separator } from "@/components/ui/separator";

const GAMES = ["Snake Classic", "Memory Match", "Space Shooter", "Other"];

export default function CommunityPage() {
  const [user, setUser] = React.useState(null);
  const [showShare, setShowShare] = useState(false);
  const [selectedMoment, setSelectedMoment] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [shareData, setShareData] = useState({ title: "", description: "", game_name: "", file: null });
  const queryClient = useQueryClient();

  React.useEffect(() => { base44.auth.me().then(setUser).catch(() => {}); }, []);

  const { data: moments = [] } = useQuery({
    queryKey: ['moments'],
    queryFn: () => base44.entities.GameMoment.list('-created_date'),
  });

  const { data: userReactions = [] } = useQuery({
    queryKey: ['momentReactions', user?.email],
    queryFn: () => user ? base44.entities.MomentReaction.filter({ user_email: user.email }) : [],
    enabled: !!user,
  });

  const hasReacted = (momentId) => userReactions.some(r => r.moment_id === momentId);

  const shareMomentMutation = useMutation({
    mutationFn: async (data) => {
      setUploading(true);
      const { file_url } = await base44.integrations.Core.UploadFile({ file: data.file });
      return base44.entities.GameMoment.create({ title: data.title, description: data.description, game_name: data.game_name, image_url: file_url, user_email: user.email, user_name: user.full_name });
    },
    onSuccess: () => { queryClient.invalidateQueries(['moments']); setShowShare(false); setShareData({ title: "", description: "", game_name: "", file: null }); setUploading(false); },
  });

  const reactMutation = useMutation({
    mutationFn: async (moment) => {
      if (hasReacted(moment.id)) return;
      await base44.entities.MomentReaction.create({ moment_id: moment.id, user_email: user.email });
      return base44.entities.GameMoment.update(moment.id, { reactions: (moment.reactions || 0) + 1 });
    },
    onSuccess: () => { queryClient.invalidateQueries(['moments']); queryClient.invalidateQueries(['momentReactions']); },
  });

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-5xl font-bold text-white mb-2 bg-gradient-to-r from-orange-400 to-red-400 bg-clip-text text-transparent">Community Moments</h1>
            <p className="text-gray-400 text-lg">Share your funniest and most epic gaming moments!</p>
          </div>
          {user && <Button onClick={() => setShowShare(true)} className="bg-gradient-to-r from-orange-500 to-red-500"><Upload className="w-4 h-4 mr-2" />Share Moment</Button>}
        </div>

        <div className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6">
          {moments.map((moment) => (
            <Card key={moment.id} className="bg-slate-800/50 border-purple-500/20 backdrop-blur-sm hover:border-purple-500/50 transition-all duration-300 card-glow break-inside-avoid cursor-pointer"
              onClick={() => setSelectedMoment(moment)}>
              <CardContent className="p-0">
                <img src={moment.image_url} alt={moment.title} className="w-full object-cover rounded-t-lg" />
                <div className="p-4">
                  <h3 className="text-white font-bold text-lg mb-1">{moment.title}</h3>
                  {moment.description && <p className="text-gray-400 text-sm mb-3">{moment.description}</p>}
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-purple-400 text-xs font-medium">{moment.game_name}</div>
                      <div className="text-gray-500 text-xs">by {moment.user_name}</div>
                    </div>
                    <button onClick={(e) => { e.stopPropagation(); if (!hasReacted(moment.id) && user) reactMutation.mutate(moment); }}
                      disabled={hasReacted(moment.id) || !user}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${hasReacted(moment.id) ? "bg-red-600/30 cursor-not-allowed" : "bg-slate-900/50 hover:bg-red-600/20 group"}`}>
                      <Heart className={`w-4 h-4 text-red-400 ${hasReacted(moment.id) ? "fill-red-400" : ""}`} />
                      <span className="text-white font-medium">{moment.reactions || 0}</span>
                    </button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {moments.length === 0 && (
          <div className="text-center text-gray-500 py-20">
            <Flame className="w-20 h-20 mx-auto mb-4 opacity-50" />
            <p className="text-xl mb-2">No moments shared yet</p>
            <p>Be the first to share an epic gaming moment!</p>
          </div>
        )}

        <Dialog open={showShare} onOpenChange={setShowShare}>
          <DialogContent className="bg-slate-800 border-purple-500/30">
            <DialogHeader><DialogTitle className="text-white">Share Epic Moment</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <Input value={shareData.title} onChange={(e) => setShareData({ ...shareData, title: e.target.value })} placeholder="Epic clutch play!" className="bg-slate-900/50 border-purple-500/30 text-white" />
              <Select value={shareData.game_name} onValueChange={(v) => setShareData({ ...shareData, game_name: v })}>
                <SelectTrigger className="bg-slate-900/50 border-purple-500/30 text-white"><SelectValue placeholder="Select game" /></SelectTrigger>
                <SelectContent className="bg-slate-800 border-purple-500/30">
                  {GAMES.map((g) => <SelectItem key={g} value={g} className="text-white">{g}</SelectItem>)}
                </SelectContent>
              </Select>
              <Textarea value={shareData.description} onChange={(e) => setShareData({ ...shareData, description: e.target.value })} placeholder="What happened..." className="bg-slate-900/50 border-purple-500/30 text-white" />
              <Input type="file" accept="image/*" onChange={(e) => setShareData({ ...shareData, file: e.target.files[0] })} className="bg-slate-900/50 border-purple-500/30 text-white" />
              <Button onClick={() => shareMomentMutation.mutate(shareData)} disabled={!shareData.title || !shareData.game_name || !shareData.file || uploading}
                className="w-full bg-gradient-to-r from-orange-500 to-red-500">
                {uploading ? "Uploading..." : "Share Moment"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={!!selectedMoment} onOpenChange={() => setSelectedMoment(null)}>
          <DialogContent className="bg-slate-800 border-purple-500/30 max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2">
                <Trophy className="w-5 h-5 text-yellow-500" />{selectedMoment?.title}
              </DialogTitle>
            </DialogHeader>
            {selectedMoment && (
              <div className="space-y-4">
                <img src={selectedMoment.image_url} alt={selectedMoment.title} className="w-full rounded-lg" />
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-purple-400 font-medium">{selectedMoment.game_name}</div>
                    <div className="text-gray-500 text-sm">by {selectedMoment.user_name}</div>
                  </div>
                  <button onClick={() => { if (!hasReacted(selectedMoment.id) && user) reactMutation.mutate(selectedMoment); }}
                    disabled={hasReacted(selectedMoment.id) || !user}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg ${hasReacted(selectedMoment.id) ? "bg-red-600/30 cursor-not-allowed" : "bg-slate-900/50 hover:bg-red-600/20"}`}>
                    <Heart className={`w-5 h-5 text-red-400 ${hasReacted(selectedMoment.id) ? "fill-red-400" : ""}`} />
                    <span className="text-white">{selectedMoment.reactions || 0}</span>
                  </button>
                </div>
                <Separator className="bg-purple-500/20" />
                <CommentSection momentId={selectedMoment.id} user={user} />
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
