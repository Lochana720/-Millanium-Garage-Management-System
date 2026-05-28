import React from 'react';
import VehicleList from '../../components/VehicleList';

const AdminVehiclesPage = () => (
  <div>
    <h1>All Vehicles</h1>
    <VehicleList isAdmin={true} />
  </div>
);

export default AdminVehiclesPage;