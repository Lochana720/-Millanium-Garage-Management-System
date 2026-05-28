import React from 'react';
import VehicleList from '../../components/VehicleList.js';
import VehicleForm from '../../components/VehicleForm.js';

const MyVehiclesPage = () => (
  <div>
    <h1>My Vehicles</h1>
    <VehicleForm onSuccess={() => window.location.reload()} />
    <VehicleList isAdmin={false} />
  </div>
);

export default MyVehiclesPage;