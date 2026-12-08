import {defineStore} from "pinia";
import {showNotification} from "@/utils/message.js";

export const useWebSocketStore = defineStore('websocketStore', {
    state() {
        return {
            data: [],
            status: 'Waiting Connect',
            message: '',
            socket: null,
            interval: null,
            count: 0,
            url: '',
            onConnected: null,
            manualClose: false,
            reconnectTimer: null,
        }
    },
    actions: {
        setData(data) {
            if (this.count >= 15) {
                // 删除this.data的最后数据
                this.data.pop()
                this.data.unshift(data)
            } else {
                this.data.unshift(data)
            }
        },
        connect(url, onConnected = null) {
            // 记录连接信息，供断线自动重连使用
            this.url = url
            if (onConnected) {
                this.onConnected = onConnected
            }
            this.manualClose = false
            clearTimeout(this.reconnectTimer)

            // 避免重复创建连接
            if (this.socket) {
                this.socket.onclose = null
                this.socket.close()
                this.socket = null
            }

            this.socket = new WebSocket(url);
            this.socket.onopen = () => {
                if (this.socket.readyState === WebSocket.OPEN) {
                    this.status = 'Connected'
                    this.sendHeartbeat()
                    // 连接真正建立后回调（如发送start命令）
                    if (this.onConnected) {
                        this.onConnected()
                    }
                }
            };
            this.socket.onclose = () => {
                clearInterval(this.interval)
                this.status = 'Waiting Connect'
                this.socket = null
                // 非手动关闭时自动重连，重连只恢复连接，不自动重新start串口
                if (!this.manualClose && this.url) {
                    this.reconnectTimer = setTimeout(() => {
                        if (!this.manualClose) {
                            this.connect(this.url)
                        }
                    }, 3000)
                }
            };
            this.socket.onerror = (e) => {
                // 只记录日志，关闭与重连统一交给onclose处理
                console.error('WebSocket Error:', e);
            };
            this.socket.onmessage = (e) => {
                const parsedData = JSON.parse(e.data);
                if (parsedData.type === "serial_data") {
                    this.setData(parsedData.data)
                    this.count += 1
                } else if (parsedData.type === "notification") {
                    showNotification('Success', parsedData.data, 'success', 3000, 'top-right')
                } else if (parsedData.type === "error") {
                    showNotification('Error', parsedData.data, 'error', 10000, 'top-right')
                } else if (parsedData.type === "heart") {
                } else if (parsedData.type === "warning") {
                    showNotification('Warning', parsedData.data, 'warning', 3000, 'top-right')
                }
            }
        },
        disconnect() {
            this.manualClose = true
            clearTimeout(this.reconnectTimer)
            clearInterval(this.interval)
            if (this.socket) {
                this.socket.close();
                this.socket = null
            }
            this.status = 'Waiting Connect'
        },
        sendData(data) {
            if (this.socket && this.socket.readyState === WebSocket.OPEN) {
                this.socket.send(JSON.stringify(data))
            }
        },
        sendHeartbeat() {
            this.interval = setInterval(() => {
                if (this.socket && this.socket.readyState === WebSocket.OPEN) {
                    this.socket.send(JSON.stringify({cmd:'heart', param:{}}))
                }
            }, 60000)
        }
    }
})
