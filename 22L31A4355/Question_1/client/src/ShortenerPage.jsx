import React, { useState } from 'react';
import {
  Container, Typography, TextField, Button, Box, Alert, Table, TableBody, TableCell, TableHead, TableRow,
  IconButton, Select, MenuItem, FormControl, InputLabel,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import axios from 'axios';
import { Link } from 'react-router-dom';

const API_BASE = 'http://localhost:3001';

function ShortenerPage() {
  const [forms, setForms] = useState([{ url: '', validity: '', shortcode: '' }]);
  const [results, setResults] = useState([]);
  const [error, setError] = useState('');

  const addForm = () => {
    if (forms.length < 5) {
      setForms([...forms, { url: '', validity: '', shortcode: '' }]);
    }
  };

  const removeForm = (index) => {
    const newForms = forms.filter((_, i) => i !== index);
    setForms(newForms);
  };

  const handleChange = (index, field, value) => {
    const newForms = [...forms];
    newForms[index][field] = value;
    setForms(newForms);
  };

  const validateForm = (form) => {
    try {
      new URL(form.url);
    } catch {
      return 'Invalid URL format';
    }
    if (form.validity && (isNaN(parseInt(form.validity)) || parseInt(form.validity) <= 0)) {
      return 'Validity must be a positive integer';
    }
    if (form.shortcode && !/^[a-zA-Z0-9]+$/.test(form.shortcode)) {
      return 'Shortcode must be alphanumeric';
    }
    return null;
  };

  const handleSubmit = async () => {
    setError('');
    setResults([]);
    for (const form of forms) {
      const valError = validateForm(form);
      if (valError) {
        setError(valError);
        return;
      }
    }
    try {
      console.log('Submitting forms:', forms); // Logging
      const promises = forms.map((form) =>
        axios.post(`${API_BASE}/shorturls`, {
          url: form.url,
          validity: form.validity || undefined,
          shortcode: form.shortcode || undefined,
        })
      );
      const responses = await Promise.all(promises);
      const newResults = responses.map((res) => res.data);
      setResults(newResults);
      // Store shortcodes in localStorage
      const shortcodes = newResults.map((res) => res.shortLink.split('/').pop());
      const existing = JSON.parse(localStorage.getItem('shortcodes') || '[]');
      const updated = [...new Set([...existing, ...shortcodes])];
      localStorage.setItem('shortcodes', JSON.stringify(updated));
      console.log('Stored shortcodes:', updated); // Logging
    } catch (err) {
      setError(err.response?.data?.error || 'Error creating short URLs');
      console.error('Submission error:', err); // Logging
    }
  };

  return (
    <Container maxWidth="md">
      <Typography variant="h4" gutterBottom>URL Shortener</Typography>
      {forms.map((form, index) => (
        <Box key={index} display="flex" alignItems="center" mb={2}>
          <TextField
            label="Original URL"
            value={form.url}
            onChange={(e) => handleChange(index, 'url', e.target.value)}
            fullWidth
            required
            sx={{ mr: 1 }}
          />
          <FormControl sx={{ minWidth: 120, mr: 1 }}>
            <InputLabel>Validity (min)</InputLabel>
            <Select
              value={form.validity}
              label="Validity (min)"
              onChange={(e) => handleChange(index, 'validity', e.target.value)}
            >
              <MenuItem value="">Default (30)</MenuItem>
              <MenuItem value="10">10</MenuItem>
              <MenuItem value="30">30</MenuItem>
              <MenuItem value="60">60</MenuItem>
            </Select>
          </FormControl>
          <TextField
            label="Preferred Shortcode"
            value={form.shortcode}
            onChange={(e) => handleChange(index, 'shortcode', e.target.value)}
            sx={{ mr: 1 }}
          />
          {forms.length > 1 && (
            <IconButton onClick={() => removeForm(index)} color="error">
              <RemoveIcon />
            </IconButton>
          )}
        </Box>
      ))}
      {forms.length < 5 && (
        <Button startIcon={<AddIcon />} onClick={addForm}>Add URL</Button>
      )}
      <Box mt={2}>
        <Button variant="contained" onClick={handleSubmit}>Shorten URLs</Button>
      </Box>
      {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
      {results.length > 0 && (
        <Box mt={4}>
          <Typography variant="h6">Results</Typography>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Short Link</TableCell>
                <TableCell>Expiry</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {results.map((res, idx) => (
                <TableRow key={idx}>
                  <TableCell>{res.shortLink}</TableCell>
                  <TableCell>{res.expiry}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      )}
      <Box mt={2}>
        <Button component={Link} to="/stats">View Statistics</Button>
      </Box>
    </Container>
  );
}

export default ShortenerPage;