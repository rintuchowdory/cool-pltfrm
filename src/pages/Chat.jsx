import React, { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MessageCircle, Send, User } from "lucide-react";
import { format } from "date-fns";

export default function ChatPage() {
  const [user, setUser] = useState(null);
  const [selectedFriend, setSelectedFriend] = useState(null);
  const [message, setMessage] = useState("");
  const messagesEndRef = useRef(null);
  const queryClient = useQueryClient();

  useEffect(() => { base44.auth.me().then(setUser).catch(() => {}); }, []);

  const { data: friends = [] } = useQuery({
    queryKey: ['chatFriends', user?.email],
    queryFn: async () => {
      if (!user) return [];
      const sent = await base44.entities.FriendRequest.filter({ from_user_email: user.email, status: 'accepted' });
      const received = await base44.entities.FriendRequest.filter({ to_user_email: user.email, status: 'accepted' });
      const emails = new Set();
      sent.forEach(f => emails.add(f.to_user_email));
      received.forEach(f => emails.add(f.from_user_email));
      const list = [];
      for (const email of emails) {
        const users = await base44.entities.User.filter({ email });
        if (users.length > 0) list.push(users[0]);
      }
      return list;
    },
    enabled: !!user,
  });

  const { data: messages = [] } = useQuery({
    queryKey: ['messages', user?.email, selectedFriend?.email],
    queryFn: async () => {
      if (!user || !selectedFriend) return [];
      const sent = await base44.entities.ChatMessage.filter({ sender_email: user.email, receiver_email: selectedFriend.email }, '-created_date', 100);
      const received = await base44.entities.ChatMessage.filter({ sender_email: selectedFriend.email, receiver_email: user.email }, '-created_date', 100);
      return [...sent, ...received].sort((a, b) => new Date(a.created_date) - new Date(b.created_date));
    },
    enabled: !!user && !!selectedFriend,
    refetchInterval: 3000,
  });

  const sendMutation = useMutation({
    mutationFn: (text) => base44.entities.ChatMessage.create({
      sender_email: user.email, sender_name: user.full_name,
      receiver_email: selectedFriend.email, message: text,
    }),
    onSuccess: () => { queryClient.invalidateQueries(['messages']); setMessage(""); },
  });

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-5xl font-bold text-white mb-2 bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">Chat</h1>
          <p className="text-gray-400 text-lg">Message your gaming friends!</p>
        </div>
        <div className="grid lg:grid-cols-4 gap-6 h-[600px]">
          <Card className="bg-slate-800/50 border-purple-500/20 backdrop-blur-sm">
            <CardHeader><CardTitle className="text-white text-lg">Friends</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {friends.map((friend) => (
                <div key={friend.id} onClick={() => setSelectedFriend(friend)}
                  className={`p-3 rounded-lg cursor-pointer transition-colors ${selectedFriend?.email === friend.email ? "bg-purple-600" : "bg-slate-900/50 hover:bg-slate-900/70"}`}>
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold">
                      {friend.full_name[0]}
                    </div>
                    <div>
                      <p className="text-white font-medium truncate">{friend.full_name}</p>
                      <p className="text-xs text-gray-400 truncate">{friend.email}</p>
                    </div>
                  </div>
                </div>
              ))}
              {friends.length === 0 && <div className="text-center text-gray-500 py-8"><User className="w-12 h-12 mx-auto mb-2 opacity-50" /><p className="text-sm">No friends yet</p></div>}
            </CardContent>
          </Card>

          <Card className="lg:col-span-3 bg-slate-800/50 border-purple-500/20 backdrop-blur-sm flex flex-col">
            <CardHeader className="border-b border-purple-500/20">
              <CardTitle className="text-white flex items-center gap-2">
                <MessageCircle className="w-5 h-5" />
                {selectedFriend ? selectedFriend.full_name : <span className="text-gray-400">Select a friend to chat</span>}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col p-4 overflow-hidden">
              {selectedFriend ? (
                <>
                  <div className="flex-1 overflow-y-auto space-y-3 mb-4">
                    {messages.map((msg) => {
                      const isOwn = msg.sender_email === user?.email;
                      return (
                        <div key={msg.id} className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
                          <div className={`max-w-xs px-4 py-2 rounded-2xl ${isOwn ? "bg-gradient-to-r from-purple-600 to-blue-600 text-white" : "bg-slate-700 text-white"}`}>
                            <p>{msg.message}</p>
                            <p className="text-xs mt-1 opacity-70">{format(new Date(msg.created_date), "HH:mm")}</p>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>
                  <div className="flex gap-2">
                    <Input value={message} onChange={(e) => setMessage(e.target.value)}
                      onKeyPress={(e) => e.key === "Enter" && message.trim() && sendMutation.mutate(message)}
                      placeholder="Type a message..." className="bg-slate-900/50 border-purple-500/30 text-white" />
                    <Button onClick={() => message.trim() && sendMutation.mutate(message)} disabled={!message.trim()}
                      className="bg-gradient-to-r from-purple-500 to-blue-500"><Send className="w-4 h-4" /></Button>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center text-gray-500">
                  <div className="text-center">
                    <MessageCircle className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p>Select a friend to start chatting</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
