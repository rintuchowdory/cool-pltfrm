import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MessageCircle, Send, Trash2 } from "lucide-react";
import { format } from "date-fns";

export default function CommentSection({ videoId, momentId, user }) {
  const [newComment, setNewComment] = useState("");
  const queryClient = useQueryClient();

  const queryKey = videoId ? ['comments', 'video', videoId] : ['comments', 'moment', momentId];

  const { data: comments = [] } = useQuery({
    queryKey,
    queryFn: () => {
      if (videoId) return base44.entities.Comment.filter({ video_id: videoId }, '-created_date');
      return base44.entities.Comment.filter({ moment_id: momentId }, '-created_date');
    },
    refetchInterval: 10000,
  });

  const addCommentMutation = useMutation({
    mutationFn: (content) => base44.entities.Comment.create({
      content, user_email: user.email, user_name: user.full_name,
      ...(videoId ? { video_id: videoId } : { moment_id: momentId }),
    }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey }); setNewComment(""); },
  });

  const deleteCommentMutation = useMutation({
    mutationFn: (id) => base44.entities.Comment.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });

  return (
    <div className="space-y-4">
      <h3 className="text-white font-semibold flex items-center gap-2">
        <MessageCircle className="w-5 h-5" /> Comments ({comments.length})
      </h3>

      {user && (
        <div className="space-y-3">
          <Textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Write a comment..."
            className="bg-slate-900/50 border-purple-500/30 text-white resize-none"
            rows={3}
          />
          <Button
            onClick={() => { if (newComment.trim()) addCommentMutation.mutate(newComment); }}
            disabled={!newComment.trim() || addCommentMutation.isPending}
            className="bg-gradient-to-r from-purple-500 to-blue-500"
          >
            <Send className="w-4 h-4 mr-2" /> Post Comment
          </Button>
        </div>
      )}

      <div className="space-y-3 max-h-96 overflow-y-auto">
        {comments.map((comment) => (
          <div key={comment.id} className="p-4 bg-slate-900/50 rounded-lg">
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-sm">
                  {comment.user_name[0]}
                </div>
                <div>
                  <p className="text-white font-medium text-sm">{comment.user_name}</p>
                  <p className="text-xs text-gray-500">{format(new Date(comment.created_date), "MMM d, yyyy 'at' HH:mm")}</p>
                </div>
              </div>
              {user && (user.email === comment.user_email || user.role === 'admin') && (
                <Button variant="ghost" size="sm" onClick={() => deleteCommentMutation.mutate(comment.id)}
                  className="text-red-400 hover:text-red-300 hover:bg-red-900/20">
                  <Trash2 className="w-4 h-4" />
                </Button>
              )}
            </div>
            <p className="text-gray-300 text-sm">{comment.content}</p>
          </div>
        ))}
        {comments.length === 0 && (
          <div className="text-center text-gray-500 py-8">
            <MessageCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>No comments yet. Be the first to comment!</p>
          </div>
        )}
      </div>
    </div>
  );
}
