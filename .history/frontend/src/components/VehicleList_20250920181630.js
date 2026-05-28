import React, { useEffect, useState } from 'react';
import { vehicleAPI } from '../services/api';

const VehicleList = ({ isAdmin }) => {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    vehicleAPI.getAll().then(res => {
      setVehicles(res.data);
      setLoading(false);
    });
  }, []);

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <h2>{isAdmin ? 'All Vehicles' : 'My Vehicles'}</h2>
      <ul>
        {vehicles.map(v => (
          <li key={v._id}>
            {v.make} {v.model} ({v.year}) - {v.registration}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default VehicleList;