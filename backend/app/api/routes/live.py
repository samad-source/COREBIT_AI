from collections import defaultdict

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

router = APIRouter(tags=["live-inspection"])

# Development-only counters. Replace with a proper stream/session manager
# when authentication, multi-worker deployment and inference queues are added.
received_frames = defaultdict(int)


@router.websocket("/live/{inspection_id}")
async def live_inspection(websocket: WebSocket, inspection_id: str):
    await websocket.accept()
    received_frames[inspection_id] = 0

    try:
        while True:
            frame_bytes = await websocket.receive_bytes()
            received_frames[inspection_id] += 1

            # This endpoint only confirms transport. It does NOT analyse
            # the image or claim that a defect has been detected.
            await websocket.send_json(
                {
                    "type": "frame_received",
                    "inspection_id": inspection_id,
                    "frame_number": received_frames[inspection_id],
                    "bytes_received": len(frame_bytes),
                    "inference_status": "not_configured",
                }
            )
    except WebSocketDisconnect:
        pass
