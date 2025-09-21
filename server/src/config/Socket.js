import { Server } from "socket.io";
import jwt from 'jsonwebtoken';
import cookie from 'cookie';
import User from '../models/User.js';
import Notification from "../models/Notifications.js";

// Store online users
const onlineUsers = new Map();

let io;

const setupSocket = (server) => {
    io = new Server(server, {
        cors: {
            origin: process.env.CLIENT_URL || "http://localhost:3000",
            methods: ["GET", "POST"],
            credentials: true
        }
    });

    // Authenticate socket connection using cookies
    io.use(async (socket, next) => {
        try {
            // Get cookies from handshake
            const cookies = cookie.parse(socket.handshake.headers.cookie || '');
            const token = cookies.token;

            if (!token) {
                return next(new Error('Authentication error: No token found'));
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const user = await User.findById(decoded.userId);

            if (!user) {
                return next(new Error('Authentication error: User not found'));
            }

            socket.userId = user._id.toString();
            socket.user = user;

            // Mark user as online
            await User.findByIdAndUpdate(user._id, {
                isOnline: true,
                lastSeen: new Date()
            });

            // Add user to online users map
            onlineUsers.set(socket.userId, {
                socketId: socket.id,
                user: user
            });

            next();
        } catch (err) {
            next(new Error('Authentication error: Invalid token'));
        }
    });

    io.on('connection', (socket) => {
        console.log('User connected:', socket.userId);

        // Join a room for the user
        socket.join(socket.userId);

        // Broadcast online status to friends
        socket.broadcast.emit('user_online', {
            userId: socket.userId,
            isOnline: true
        });

        // Handle joining chat rooms
        socket.on('join_chat', (chatId) => {
            socket.join(chatId);
            console.log(`User ${socket.userId} joined chat ${chatId}`);
        });

        // Handle leaving chat rooms
        socket.on('leave_chat', (chatId) => {
            socket.leave(chatId);
            console.log(`User ${socket.userId} left chat ${chatId}`);
        });

        // Handle sending messages
        socket.on('send_message', async (data) => {
            try {
                // Save message to database (we'll implement this later)
                // For now, we'll just broadcast the message

                // Broadcast to all users in the chat except sender
                socket.to(data.chatId).emit('receive_message', data);

                // Create notification for offline users
                // This would require additional logic to determine offline users
            } catch (error) {
                console.error('Error sending message:', error);
                socket.emit('message_error', {
                    error: 'Failed to send message'
                });
            }
        });

        // Handle typing indicators
        socket.on('typing', (data) => {
            socket.to(data.chatId).emit('user_typing', {
                userId: socket.userId,
                isTyping: data.isTyping,
                userName: socket.user.name
            });
        });

        // Handle friend requests
        socket.on('send_friend_request', async (data) => {
            try {
                // In a real implementation, we would save the friend request to the database first
                // Then create a notification and emit it to the recipient

                // Create notification for recipient
                const notification = await Notification.create({
                    recipient: data.toUserId,
                    sender: socket.userId,
                    type: 'friend_request',
                    title: 'New Friend Request',
                    content: `${socket.user.name} sent you a friend request`,
                    relatedEntity: data.requestId,
                    onModel: 'FriendRequest',
                    metadata: {
                        requestId: data.requestId
                    }
                });

                await notification.populate('sender', 'name avatar');

                // Send notification to recipient if online
                const recipientSocket = onlineUsers.get(data.toUserId);
                if (recipientSocket) {
                    io.to(recipientSocket.socketId).emit('new_notification', notification);
                }

                socket.emit('friend_request_sent', {
                    success: true,
                    message: 'Friend request sent successfully'
                });
            } catch (error) {
                console.error('Error sending friend request:', error);
                socket.emit('friend_request_error', {
                    error: 'Failed to send friend request'
                });
            }
        });

        // Handle notification read status
        socket.on('mark_notification_read', async (notificationId) => {
            try {
                await Notification.findByIdAndUpdate(notificationId, { isRead: true });
                socket.emit('notification_read', notificationId);
            } catch (error) {
                console.error('Error marking notification as read:', error);
            }
        });

        // Handle disconnect
        socket.on('disconnect', async () => {
            console.log('User disconnected:', socket.userId);

            // Remove user from online users map
            onlineUsers.delete(socket.userId);

            // Mark user as offline
            try {
                await User.findByIdAndUpdate(socket.userId, {
                    isOnline: false,
                    lastSeen: new Date()
                });

                // Broadcast offline status to friends
                socket.broadcast.emit('user_offline', {
                    userId: socket.userId,
                    isOnline: false
                });
            } catch (error) {
                console.error('Error updating user status:', error);
            }
        });

        socket.on('user_active', async () => {
            try {
                await User.findByIdAndUpdate(socket.userId, {
                    isOnline: true,
                    lastSeen: new Date()
                });

                // Broadcast updated status to friends
                const user = await User.findById(socket.userId).populate('friends.user');
                user.friends.forEach(friend => {
                    socket.broadcast.to(friend.user._id.toString()).emit('user_status', {
                        userId: socket.userId,
                        isOnline: true,
                        lastSeen: new Date()
                    });
                });
            } catch (error) {
                console.error('Error updating user activity:', error);
            }
        });

        // Add a heartbeat mechanism
        setInterval(() => {
            socket.emit('ping', { timestamp: Date.now() });
        }, 30000); // Every 30 seconds

        socket.on('pong', async (data) => {
            // User is still connected
            await User.findByIdAndUpdate(socket.userId, {
                lastSeen: new Date()
            });
        });
    });

    return io;
};

// Helper function to send notifications to specific users
const sendNotificationToUser = (userId, notificationData) => {
    const userSocket = onlineUsers.get(userId);
    if (userSocket) {
        io.to(userSocket.socketId).emit('new_notification', notificationData);
    }
};

// Helper function to check if a user is online
const isUserOnline = (userId) => {
    return onlineUsers.has(userId);
};

export default setupSocket;
export { sendNotificationToUser, isUserOnline };