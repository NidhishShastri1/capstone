import { useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  Alert,
  LinearProgress,
  Stack,
  FormHelperText,
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import apiService from '../services/api';

interface UploadFormProps {
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

export const UploadForm = ({ onSuccess, onError }: UploadFormProps) => {
  const [claimForm, setClaimForm] = useState<File | null>(null);
  const [combinedDocument, setCombinedDocument] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);

  const validateFile = (file: File): string | null => {
    if (file.type !== 'application/pdf') {
      return 'Only PDF files are allowed';
    }
    if (file.size > 10 * 1024 * 1024) {
      return 'File size must not exceed 10MB';
    }
    return null;
  };

  const handleClaimFormChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const error = validateFile(file);
    if (error) {
      setErrors((prev) => [...prev.filter((e) => !e.includes('Claim Form')), `Claim Form: ${error}`]);
      setClaimForm(null);
    } else {
      setClaimForm(file);
      setErrors((prev) => prev.filter((e) => !e.includes('Claim Form')));
    }
  };

  const handleCombinedDocumentChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const error = validateFile(file);
    if (error) {
      setErrors((prev) => [...prev.filter((e) => !e.includes('Combined Document')), `Combined Document: ${error}`]);
      setCombinedDocument(null);
    } else {
      setCombinedDocument(file);
      setErrors((prev) => prev.filter((e) => !e.includes('Combined Document')));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: string[] = [];

    if (!claimForm) {
      newErrors.push('Claim Form is required');
    }
    if (!combinedDocument) {
      newErrors.push('Combined Document is required');
    }

    if (newErrors.length > 0) {
      setErrors(newErrors);
      return false;
    }

    setErrors([]);
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      onError('Please fill all required fields correctly');
      return;
    }

    setUploading(true);
    setUploadProgress(10);

    try {
      if (!claimForm || !combinedDocument) return;
      setUploadProgress(30);
      await apiService.uploadClaim(claimForm, combinedDocument);
      setUploadProgress(100);

      setUploading(false);
      setUploadProgress(0);
      setClaimForm(null);
      setCombinedDocument(null);

      const fileInput1 = document.getElementById('claim-form-input') as HTMLInputElement;
      const fileInput2 = document.getElementById('combined-doc-input') as HTMLInputElement;
      if (fileInput1) fileInput1.value = '';
      if (fileInput2) fileInput2.value = '';

      onSuccess('Files uploaded successfully! Your claim has been submitted for processing.');
    } catch (error) {
      setUploading(false);
      onError('An error occurred during upload. Please try again.');
    }
  };

  const canSubmit = claimForm !== null && combinedDocument !== null && !uploading;

  return (
    <Card sx={{ maxWidth: 600, mx: 'auto' }}>
      <CardContent>
        <Typography variant="h6" gutterBottom sx={{ fontWeight: 700, mb: 3 }}>
          Upload Claim Documents
        </Typography>

        {errors.length > 0 && (
          <Alert severity="error" sx={{ mb: 3 }}>
            <Stack spacing={1}>
              {errors.map((error, index) => (
                <Typography key={index} variant="body2">
                  • {error}
                </Typography>
              ))}
            </Stack>
          </Alert>
        )}

        <Stack spacing={3}>
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
              Claim Form (PDF) *
            </Typography>
            <input
              id="claim-form-input"
              type="file"
              accept=".pdf"
              onChange={handleClaimFormChange}
              style={{
                display: 'block',
                padding: '12px',
                border: errors.some((e) => e.includes('Claim Form')) ? '2px solid #d32f2f' : '2px dashed #1976d2',
                borderRadius: '4px',
                cursor: 'pointer',
                width: '100%',
                boxSizing: 'border-box',
                backgroundColor: '#f5f5f5',
              }}
            />
            {claimForm && (
              <FormHelperText sx={{ color: '#2e7d32', mt: 1 }}>
                ✓ {claimForm.name}
              </FormHelperText>
            )}
          </Box>

          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
              Combined Document (PDF) *
            </Typography>
            <input
              id="combined-doc-input"
              type="file"
              accept=".pdf"
              onChange={handleCombinedDocumentChange}
              style={{
                display: 'block',
                padding: '12px',
                border: errors.some((e) => e.includes('Combined Document')) ? '2px solid #d32f2f' : '2px dashed #1976d2',
                borderRadius: '4px',
                cursor: 'pointer',
                width: '100%',
                boxSizing: 'border-box',
                backgroundColor: '#f5f5f5',
              }}
            />
            {combinedDocument && (
              <FormHelperText sx={{ color: '#2e7d32', mt: 1 }}>
                ✓ {combinedDocument.name}
              </FormHelperText>
            )}
          </Box>

          {uploading && (
            <Box>
              <Typography variant="body2" sx={{ mb: 1 }}>
                Uploading... {uploadProgress}%
              </Typography>
              <LinearProgress variant="determinate" value={uploadProgress} />
            </Box>
          )}

          <Button
            variant="contained"
            startIcon={<CloudUploadIcon />}
            onClick={handleSubmit}
            disabled={!canSubmit}
            fullWidth
            sx={{
              py: 1.5,
              fontSize: '1rem',
              fontWeight: 600,
              textTransform: 'none',
            }}
          >
            {uploading ? `Uploading (${uploadProgress}%)` : 'Submit Claim'}
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
};
