'use client'
import { useEffect, useState } from "react";
import { io } from "socket.io-client";

export default function ChatApp() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [currentRoom, setCurrentRoom] = useState("");
  const [availableRooms, setAvailableRooms] = useState(["general", "random"]);
  const [newRoomName, setNewRoomName] = useState("");
  const [username, setUsername] = useState("");
  const [socket, setSocket] = useState(null);


  useEffect(() => {
    // Initialize socket connection
    fetch("/api/socket").then(() => {
      const newSocket = io();
      setSocket(newSocket);

      newSocket.on("connect", () => {
        console.log("🟢 Connected:", newSocket.id);
        setIsConnected(true);
      });

      newSocket.on("message", (msg) => {
        setMessages((prev) => [...prev, msg]);
      });

      newSocket.on("room-message", (data) => {
        if (data.room === currentRoom) {
          setMessages((prev) => [...prev, data.message]);
        }
      });

      newSocket.on("room-created", (room) => {
        setAvailableRooms(prev => [...prev, room]);
      });

      newSocket.on('disconnect', () => {
        setIsConnected(false);
      });

      return () => {
        newSocket.disconnect();
      };
    });
  }, []);


  const createRoom = () => {
    if (newRoomName.trim() && !availableRooms.includes(newRoomName)) {
      socket?.emit("create-room", newRoomName);
      setAvailableRooms(prev => [...prev, newRoomName]);
      setNewRoomName("");
    }
  };

  const joinRoom = (room) => {
    if (socket && room !== currentRoom) {
      // Leave current room if any
      if (currentRoom) {
        socket.emit("leave-room", currentRoom);
      }
      
      // Join new room
      socket.emit("join-room", room);
      setCurrentRoom(room);
      setMessages([]); 
    }
  };

  const sendMessage = () => {
    if (message.trim() && currentRoom && socket) {
      const fullMessage = username ? `${username}: ${message}` : message;
      
      socket.emit("send-room-message", {
        room: currentRoom,
        message: fullMessage
      });
      
      setMessage("");
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-6xl mx-auto bg-white rounded-lg shadow-md overflow-hidden">
        <div className="flex flex-col md:flex-row h-[80vh]">
          {/* Sidebar */}
          <div className="w-full md:w-1/4 bg-gray-800 text-white p-4">
            <h1 className="text-xl font-bold mb-6">Chat Rooms</h1>
            
            <div className="mb-6">
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Your name"
                className="w-full p-2 rounded bg-gray-700 text-white mb-2"
              />
              <div className="flex flex-col gap-4">
                <input
                  type="text"
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                  placeholder="New room name"
                  className="flex-1 p-2 rounded bg-gray-700 text-white"
                />
                <button
                  onClick={createRoom}
                  className="bg-green-600 cursor-pointer hover:bg-green-700 text-white px-3 py-2 rounded"
                  disabled={!newRoomName.trim() || availableRooms.includes(newRoomName)}
                >
                  Create
                </button>
              </div>
            </div>

            <h2 className="font-bold mb-2">Available Rooms</h2>
            <ul className="space-y-2">
              {availableRooms.map((room) => (
                <li key={room}>
                  <button
                    onClick={() => joinRoom(room)}
                    className={`w-full text-left p-2 rounded cursor-pointer ${
                      currentRoom === room ? 'bg-blue-600' : 'bg-gray-700 hover:bg-gray-600'
                    }`}
                  >
                    #{room}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Chat Area */}
          <div className="flex-1 flex flex-col">
            <div className="p-4 border-b">
              <h2 className="text-lg font-semibold">
                {currentRoom ? `Room: ${currentRoom}` : "Select a room"}
              </h2>
              <span className={`text-sm ${
                isConnected ? 'text-green-500' : 'text-red-500'
              }`}>
                {isConnected ? 'Online' : 'Offline'}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {messages.length === 0 ? (
                <div className="text-gray-500 text-center py-10">
                  {currentRoom ? "No messages yet" : "Please join a room to start chatting"}
                </div>
              ) : (
                messages.map((msg, i) => (
                  <div key={i} className="mb-3">
                    <div className="bg-gray-100 p-3 rounded-lg">
                      {msg}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="p-4 border-t">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                  placeholder={`Type your message${currentRoom ? ` in #${currentRoom}` : ''}`}
                  className="flex-1 p-3 border rounded-lg"
                  disabled={!currentRoom}
                />
                <button
                  onClick={sendMessage}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg disabled:bg-gray-400"
                  disabled={!message.trim() || !currentRoom}
                >
                  Send
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}