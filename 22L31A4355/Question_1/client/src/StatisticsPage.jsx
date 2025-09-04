import React, { useState, useEffect } from 'react';
import {
  Container, Typography, Table, TableBody, TableCell, TableHead, TableRow, Accordion, AccordionSummary,
  AccordionDetails, Box, Button,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import axios from 'axios';
import { Link } from 'react-router-dom';

const API_BASE = 'http://localhost:3001';

function StatisticsPage() {
  const [stats, setStats] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchStats = async () => {
      const shortcodes = JSON.parse(localStorage.getItem('shortcodes') || '[]');
      console.log('Fetching stats for shortcodes:', shortcodes); // Logging
      if (shortcodes.length === 0) return;
      try {
        const promises = shortcodes.map((sc) => axios.get(`${API_BASE}/shorturls/${sc}`));
        const responses = await Promise.allSettled(promises);
        const validStats = responses
          .filter((res) => res.status === 'fulfilled')
          .map((res) => res.value.data);
        setStats(validStats);
        console.log('Fetched stats:', validStats); // Logging
      } catch (err) {
        setError('Error fetching statistics');
        console.error('Fetch error:', err); // Logging
      }
    };
    fetchStats();
  }, []);

  return (
    <Container maxWidth="md">
      <Typography variant="h4" gutterBottom>URL Shortener Statistics</Typography>
      {error && <Typography color="error">{error}</Typography>}
      {stats.map((stat, index) => (
        <Accordion key={index}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography>
              Short URL: {`${API_BASE}/${stat.shortcode || stat.originalUrl.split('/').pop()}`} | Total Clicks: {stat.totalClicks} | Expiry: {stat.expiryDate}
            </Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Typography>Original URL: {stat.originalUrl}</Typography>
            <Typography>Creation Date: {stat.creationDate}</Typography>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Timestamp</TableCell>
                  <TableCell>Source</TableCell>
                  <TableCell>Location</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {stat.clicks.map((click, idx) => (
                  <TableRow key={idx}>
                    <TableCell>{click.timestamp}</TableCell>
                    <TableCell>{click.source}</TableCell>
                    <TableCell>{click.location}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </AccordionDetails>
        </Accordion>
      ))}
      <Box mt={2}>
        <Button component={Link} to="/">Back to Shortener</Button>
      </Box>
    </Container>
  );
}

export default StatisticsPage;