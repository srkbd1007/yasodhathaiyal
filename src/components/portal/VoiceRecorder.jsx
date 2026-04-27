import React, { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Mic, Square, Trash2} from 'lucide-react';

export default function VoiceRecorder({ onAudioReady, onCancel }) {
  const [isRecording, setIsRecording] = useState(false);
  const [audioURL, setAudioURL] = useState(null);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerRef = useRef(null);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(audioBlob);
        setAudioURL(url);
        
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      
      // Timer
      let seconds = 0;
      timerRef.current = setInterval(() => {
        seconds++;
        setRecordingDuration(seconds);
      }, 1000);
      
    } catch (error) {
      console.error('Error accessing microphone:', error);
      alert('Unable to access microphone. Please check permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  const cancelRecording = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setIsRecording(false);
    setAudioURL(null);
    setRecordingDuration(0);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    onCancel();
  };

  const sendAudio = () => {
    if (audioChunksRef.current.length > 0) {
      const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
      onAudioReady(audioBlob);
      setAudioURL(null);
      setRecordingDuration(0);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-4">
      {isRecording ? (
        <div className="text-center py-4">
          <div className="flex justify-center mb-3">
            <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center animate-pulse">
              <Mic className="w-8 h-8 text-red-500" />
            </div>
          </div>
          <p className="text-sm font-medium text-red-500">Recording...</p>
          <p className="text-2xl font-mono mt-2">{formatTime(recordingDuration)}</p>
          <Button 
            variant="destructive" 
            size="sm" 
            className="mt-3"
            onClick={stopRecording}
          >
            <Square className="w-3 h-3 mr-1" /> Stop Recording
          </Button>
        </div>
      ) : audioURL ? (
        <div className="space-y-3">
          <audio src={audioURL} controls className="w-full" />
          <div className="flex gap-2 justify-end">
            <Button variant="outline" size="sm" onClick={cancelRecording}>
              <Trash2 className="w-3 h-3 mr-1" /> Discard
            </Button>
            <Button size="sm" onClick={sendAudio}>
              Send Voice Message
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <Button 
            variant="outline" 
            className="w-full h-16 border-dashed"
            onClick={startRecording}
          >
            <Mic className="w-5 h-5 mr-2 text-primary" />
            Start Voice Recording
          </Button>
          <p className="text-xs text-muted-foreground text-center">
            Click to record your voice message. Maximum length: 2 minutes.
          </p>
        </div>
      )}
      {!isRecording && !audioURL && (
        <div className="flex justify-end">
          <Button variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>
        </div>
      )}
    </div>
  );
}