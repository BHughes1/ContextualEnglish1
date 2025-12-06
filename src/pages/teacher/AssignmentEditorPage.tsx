import React, { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { db, storage } from '../../firebase';
import { collection, addDoc, serverTimestamp, updateDoc, doc } from 'firebase/firestore';
import { ref, uploadBytes } from 'firebase/storage';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';

export const AssignmentEditorPage: React.FC = () => {
  const { orgId, user } = useAuth();
  const navigate = useNavigate();
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [sourceType, setSourceType] = useState<'text' | 'image'>('text');
  const [sourceText, setSourceText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId || !user) return;
    setSaving(true);

    try {
      // 1. Create Base Doc
      const docRef = await addDoc(collection(db, `organizations/${orgId}/assignments`), {
        title,
        description,
        createdByUserId: user.uid,
        classId: null, // Placeholder
        sourceType,
        sourceText: sourceType === 'text' ? sourceText : null,
        sourceImagePath: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // 2. Handle Image Upload if needed
      if (sourceType === 'image' && file) {
        const path = `organizations/${orgId}/assignments/${docRef.id}/${file.name}`;
        const storageRef = ref(storage, path);
        await uploadBytes(storageRef, file);
        await updateDoc(docRef, { sourceImagePath: path });
      }

      navigate('/teacher/assignments');
    } catch (err) {
      console.error(err);
      alert('Failed to save assignment');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-white p-6 rounded shadow">
      <h2 className="text-2xl font-bold mb-6">Create Assignment</h2>
      <form onSubmit={handleSave} className="space-y-4">
        <Input label="Title" value={title} onChange={e => setTitle(e.target.value)} required />
        <Input label="Description" value={description} onChange={e => setDescription(e.target.value)} />
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Content Source</label>
          <div className="flex space-x-4 mb-4">
            <button type="button" onClick={() => setSourceType('text')} className={`px-4 py-2 rounded ${sourceType === 'text' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100'}`}>Text</button>
            <button type="button" onClick={() => setSourceType('image')} className={`px-4 py-2 rounded ${sourceType === 'image' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100'}`}>Image Upload</button>
          </div>
          
          {sourceType === 'text' ? (
            <textarea 
              className="w-full border border-gray-300 rounded p-3 h-64 font-mono text-sm"
              placeholder="Paste English text here..."
              value={sourceText}
              onChange={e => setSourceText(e.target.value)}
              required
            />
          ) : (
            <div>
              <input type="file" accept="image/*" onChange={e => setFile(e.target.files ? e.target.files[0] : null)} required />
              <p className="text-xs text-gray-500 mt-2">Note: OCR will run automatically on upload (mocked).</p>
            </div>
          )}
        </div>

        <Button type="submit" disabled={saving} className="w-full">
          {saving ? 'Saving...' : 'Create Assignment'}
        </Button>
      </form>
    </div>
  );
};
