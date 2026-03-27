import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Video, Upload, ThumbsUp, Eye } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import CommentSection from "@/components/shared/CommentSection";
import { Separator } from "@/components/ui/separator";

export default function VideosPage() {
  const [user, setUser] = React.useState(null);
  const [showUpload, setShowUpload] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [uploadData, setUploadData] = useState({ title: "", description: "", file: null });
  const queryClient = useQueryClient();

  React.useEffect(() => { base44.auth.me().then(setUser).catch(() => {}); }, []);

  const { data: videos = [] } = useQuery({
    queryKey: ['videos'],
    queryFn: () => base44.entities.Video.list('-created_date'),
  });

  const { data: userLikes = [] } = useQuery({
    queryKey: ['videoLikes', user?.email],
    queryFn: () => user ? base44.entities.VideoLike.filter({ user_email: user.email }) : [],
    enabled: !!user,
  });

  const hasLiked = (videoId) => userLikes.some(l => l.video_id === videoId);

  const uploadMutation = useMutation({
    mutationFn: async (data) => {
      const { file_url } = await base44.integrations.Core.UploadFile({ file: data.file });
      return base44.entities.Video.create({ title: data.title, description: data.description, video_url: file_url, uploader_email: user.email, uploader_name: user.full_name });
    },
    onSuccess: () => { queryClient.invalidateQueries(['videos']); setShowUpload(false); setUploadData({ title: "", description: "", file: null }); },
  });

  const likeMutation = useMutation({
    mutationFn: async (video) => {
      if (hasLiked(video.id)) return;
      await base44.entities.VideoLike.create({ video_id: video.id, user_email: user.email });
      return base44.entities.Video.update(video.id, { likes: (video.likes || 0) + 1 });
    },
    onSuccess: () => { queryClient.invalidateQueries(['videos']); queryClient.invalidateQueries(['videoLikes']); },
  });

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-5xl font-bold text-white mb-2 bg-gradient-to-r from-pink-400 to-rose-400 bg-clip-text text-transparent">Videos</h1>
            <p className="text-gray-400 text-lg">Watch and share gaming videos!</p>
          </div>
          {user && <Button onClick={() => setShowUpload(true)} className="bg-gradient-to-r from-pink-500 to-rose-500"><Upload className="w-4 h-4 mr-2" />Upload Video</Button>}
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {videos.map((video) => (
            <Card key={video.id} className="bg-slate-800/50 border-purple-500/20 backdrop-blur-sm hover:border-purple-500/50 transition-all cursor-pointer"
              onClick={() => setSelectedVideo(video)}>
              <CardContent className="p-0">
                <div className="h-40 bg-slate-900 rounded-t-xl flex items-center justify-center">
                  <Video className="w-16 h-16 text-gray-600" />
                </div>
                <div className="p-4">
                  <h3 className="text-white font-bold mb-1 truncate">{video.title}</h3>
                  <p className="text-gray-400 text-sm mb-3">by {video.uploader_name}</p>
                  <div className="flex items-center gap-4 text-gray-400 text-sm">
                    <span className="flex items-center gap-1"><Eye className="w-4 h-4" />{video.views || 0}</span>
                    <span className="flex items-center gap-1"><ThumbsUp className="w-4 h-4" />{video.likes || 0}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {videos.length === 0 && (
          <div className="text-center text-gray-500 py-20">
            <Video className="w-20 h-20 mx-auto mb-4 opacity-50" />
            <p className="text-xl mb-2">No videos yet</p>
            <p>Be the first to upload a gaming video!</p>
          </div>
        )}

        <Dialog open={showUpload} onOpenChange={setShowUpload}>
          <DialogContent className="bg-slate-800 border-purple-500/30">
            <DialogHeader><DialogTitle className="text-white">Upload Video</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <Input value={uploadData.title} onChange={(e) => setUploadData({ ...uploadData, title: e.target.value })} placeholder="Video title" className="bg-slate-900/50 border-purple-500/30 text-white" />
              <Textarea value={uploadData.description} onChange={(e) => setUploadData({ ...uploadData, description: e.target.value })} placeholder="Description..." className="bg-slate-900/50 border-purple-500/30 text-white" />
              <Input type="file" accept="video/*" onChange={(e) => setUploadData({ ...uploadData, file: e.target.files[0] })} className="bg-slate-900/50 border-purple-500/30 text-white" />
              <Button onClick={() => uploadMutation.mutate(uploadData)} disabled={!uploadData.title || !uploadData.file || uploadMutation.isPending}
                className="w-full bg-gradient-to-r from-pink-500 to-rose-500">
                {uploadMutation.isPending ? "Uploading..." : "Upload Video"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={!!selectedVideo} onOpenChange={() => setSelectedVideo(null)}>
          <DialogContent className="bg-slate-800 border-purple-500/30 max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle className="text-white">{selectedVideo?.title}</DialogTitle></DialogHeader>
            {selectedVideo && (
              <div className="space-y-4">
                <video src={selectedVideo.video_url} controls className="w-full rounded-lg" />
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-400 text-sm">by {selectedVideo.uploader_name}</p>
                    {selectedVideo.description && <p className="text-gray-300 text-sm mt-1">{selectedVideo.description}</p>}
                  </div>
                  <button onClick={() => { if (!hasLiked(selectedVideo.id) && user) likeMutation.mutate(selectedVideo); }}
                    disabled={hasLiked(selectedVideo.id) || !user}
                    className={`flex items-center gap-1 ${hasLiked(selectedVideo.id) ? "text-pink-500 cursor-not-allowed" : "text-pink-400 hover:text-pink-300"}`}>
                    <ThumbsUp className={`w-4 h-4 ${hasLiked(selectedVideo.id) ? "fill-pink-500" : ""}`} />
                    {selectedVideo.likes || 0}
                  </button>
                </div>
                <Separator className="bg-purple-500/20" />
                <CommentSection videoId={selectedVideo.id} user={user} />
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
