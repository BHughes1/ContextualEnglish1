import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { db, storage } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

const TeacherAssignmentEditor: React.FC = () => {
  const { user, orgId, role } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [sourceType, setSourceType] = useState<'text' | 'image'>('text');
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (role !== 'teacher' && role !== 'orgAdmin') {
    return <div>Access Denied. Teachers only.</div>;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId || !user) return;
    setSubmitting(true);

    try {
      let imagePath = null;
      
      // 1. Create a placeholder doc ID to build the storage path (or generate one)
      const assignmentsRef = collection(db, `organizations/${orgId}/assignments`);
      
      // 2. Upload Image if selected
      if (sourceType === 'image' && file) {
        // We need an ID first. Let's let Firestore generate it on addDoc, 
        // but for path consistency we ideally want the ID. 
        // Simplified: We'll just upload to a temp path or use a uuid.
      }

      const docData = {
        title,
        description,
        createdByUserId: user.uid,
        sourceType,
        sourceText: sourceType === 'text' ? text : null,
        sourceImagePath: null as string | null,
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(assignmentsRef, docData);
      
      // If image, upload now using the new docRef.id
      if (sourceType === 'image' && file) {
        const storagePath = `organizations/${orgId}/assignments/${docRef.id}/${file.name}`;
        const storageRef = ref(storage, storagePath);
        await uploadBytes(storageRef, file);
        // Note: we store the PATH, not the full download URL, to verify security rules later.
      }

      alert('Assignment Created!');
      // Reset form
      setTitle('');
      setText('');
      setFile(null);
    } catch (err) {
      console.error(err);
      alert('Error creating assignment');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white shadow-md rounded-lg">
      <h2 className="text-2xl font-bold mb-6">Create New Assignment</h2>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">Title</label>
          <input 
            type="text" 
            required
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2"
            value={title}
            onChange={e => setTitle(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Description</label>
          <textarea 
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2"
            value={description}
            onChange={e => setDescription(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Source Type</label>
          <div className="flex space-x-4 mt-2">
            <button
              type="button"
              onClick={() => setSourceType('text')}
              className={`px-4 py-2 rounded ${sourceType === 'text' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
            >
              Paste Text
            </button>
            <button
              type="button"
              onClick={() => setSourceType('image')}
              className={`px-4 py-2 rounded ${sourceType === 'image' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
            >
              Upload Image (PDF/Photo)
            </button>
          </div>
        </div>

        {sourceType === 'text' ? (
          <div>
            <label className="block text-sm font-medium text-gray-700">Coursework Text</label>
            <textarea 
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 h-64"
              value={text}
              onChange={e => setText(e.target.value)}
              placeholder="Paste English text here..."
            />
          </div>
        ) : (
          <div>
            <label className="block text-sm font-medium text-gray-700">Upload Image</label>
            <input 
              type="file" 
              accept="image/*,application/pdf"
              onChange={e => setFile(e.target.files ? e.target.files[0] : null)}
              className="mt-1 block w-full"
            />
          </div>
        )}

        <button 
          type="submit" 
          disabled={submitting}
          className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none"
        >
          {submitting ? 'Creating...' : 'Create Assignment'}
        </button>
      </form>
    </div>
  );
};

export default TeacherAssignmentEditor;