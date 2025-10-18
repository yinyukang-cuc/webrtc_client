if (typeof navigator !== 'undefined' && navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
    navigator.mediaDevices.enumerateDevices().then(devices => {
        console.log(devices)
    }).catch(err => console.error('enumerateDevices error:', err))
} else {
    console.warn('navigator.mediaDevices.enumerateDevices is not available in this environment')
}


const v1 = document.querySelector('video')

const contrains = {
    video:true,
    audio:true
}

function gotLocalStream(mediaStream){
    v1.srcObject = mediaStream
}

navigator.mediaDevices.getUserMedia(contrains)
.then(gotLocalStream)
.catch((error)=>{
    console.error(error)
})


let socket = null

var state = "init"

var ls = null // local stream

var pc = null // peer connection

function connect(url) {
    
    socket = io('wss://127.0.0.1:8443') // Example URL, replace with actual server URL

    socket.addEventListener('message', (ev) => {
        log('Received:', ev.data)
    })

    socket.on('connect', (ev) => {
        console.log("connected")
        socket.emit('join', 1)
    })

    socket.on('joined', (roomid,id) => {
        state = "joined"
        createPeerConnection()
        bindTracks()
    })

    socket.on('otherjoin', (roomid) => {
        state = "joined_conn"
        // call() // realize media negotiation 
    })

    socket.on('full', (roomid,id) => {
        // hangup()
        socket.disconnect()
        state = 'init'
    })

    // emit(leave)
    socket.on('left', (roomid,id) => {
        hangup()
        socket.disconnect()
        state = 'init'
    })

    socket.on('bye', (roomid,id) => {
        hangup()
        state = 'joined_unbind'
    }
    
}

function disconnect() {
    if (!socket) return
    socket.close()
}

function sendMessage(text) {
    if (!socket || socket.readyState !== WebSocket.OPEN) {
        return
    }
    socket.send(text)
}


function createPeerConnection(){
    const configuration = { 
        iceServes: [
            {urls: 'stun:stun.l.google.com:19302'}
        ]   
    }

    let pc = new RTCPeerConnection(configuration)

    pc.onicecandidate = (event) => {
        if(event.candidate){
            sendMessage({
                type: 'candidate',
                candidate: event.candidate
            })
        }else{
            console.log('End of candidates.')
        }
    }

    pc.ontrack = (event) => {
        console.log('Remote track added:', event.streams[0])
        // Handle remote stream
    }

    // Add local tracks to the peer connection
    let localStream = v1.srcObject
    localStream.getTracks().forEach(track => {
        pc.addTrack(track, localStream)
    })

    return pc   
}

function bindTracks(){

}


window.addEventListener('load', () => {
  // 图片、样式等全部加载完毕
    connect('https://localhost:8443')

});
