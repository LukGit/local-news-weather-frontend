import React, { Component } from 'react';
import { Map as GoogleMap, Marker, GoogleApiWrapper, InfoWindow, Polygon } from 'google-maps-react';
import { withRouter } from 'react-router-dom';
import { Progress } from 'semantic-ui-react/dist/commonjs';
import { fetchWindGridData, getWindBarbURI } from '../utils/windVectors';
import { getAnimatedFireIcon } from '../utils/fireIcons';

export class MapFireReports extends Component {
  state = {
    centerGPS: this.props.gps,
    recenterGPS: {},
    activeMarker: {},
    showInfo: false,
    fireName: "",
    fireAcres: 0,
    fireContain: 0,
    fireDuration: 0,
    costToDate: 0,
    finalCost: 0,
    rawCostToDate: 0,
    rawFinalCost: 0,
    currentZoom: 5,
    windVectors: []
  };

  componentDidMount() {
    this._isMounted = true;
    this.setState({
      centerGPS: this.props.gps
    });
  }

  componentWillUnmount() {
    this._isMounted = false;
  }

  handleZoomChanged = (mapProps, map) => {
    if (map && map.getZoom() !== this.state.currentZoom) {
      this.setState({ currentZoom: map.getZoom() });
    }
  };

  handleMarkerClick = (props, marker, e) => {
    this.setState({
      fireName: props.fire.name,
      fireAcres: props.fire.acres,
      fireContain: props.fire.containment,
      fireDuration: props.fire.daysBurning,
      activeMarker: marker,
      costToDate: props.fire.costToDate,
      finalCost: props.fire.finalCost,
      rawCostToDate: props.fire.rawCostToDate,
      rawFinalCost: props.fire.rawFinalCost,
      showInfo: true,
      recenterGPS: props.position,
      currentZoom: this.state.currentZoom < 9 ? 9 : this.state.currentZoom
    });
  };

  onMapClick = () => {
    if (this.state.showInfo) {
      this.setState({
        showInfo: false
      });
    }
  };

  // Dynamic Opacity: 0% contained = 1.0 (Full) | 100% contained = 0.30 (Legible subdued floor)
  getOpacity = (containment) => {
    if (containment === null || containment === undefined) return 1.0;

    const minOpacity = 0.30;
    const maxOpacity = 1.0;
    const opacity = maxOpacity - ((containment / 100) * (maxOpacity - minOpacity));

    return parseFloat(opacity.toFixed(2));
  };

  handleMapIdle = async (mapProps, map) => {
    if (map.getZoom() < 9) {
      if (this.state.windVectors.length > 0) {
        this.setState({ windVectors: [] });
      }
      return;
    }

    const bounds = map.getBounds();
    if (!bounds) return;

    const windData = await fetchWindGridData(bounds, 3);

    if (this._isMounted && windData && windData.length > 0) {
      this.setState({ windVectors: windData });
    }
  };

  render() {
    const showPerimeters = this.state.currentZoom >= 9;

    return (
      <GoogleMap
        google={this.props.google}
        zoom={this.state.currentZoom}
        initialCenter={{ lat: 39.8283, lng: -98.5795 }}
        center={this.state.recenterGPS}
        onClick={this.onMapClick}
        onZoomChanged={this.handleZoomChanged}
        onIdle={this.handleMapIdle}
      >
        {/* Burn Perimeter Layer (Renders only when zoomed in >= 9) */}
        {showPerimeters && this.props.f_reports && this.props.f_reports.map(fire => {
          if (!this.state.fireName || this.state.fireName !== fire.name) return null;

          if (!fire.perimeterRings || fire.perimeterRings.length === 0) return null;

          return fire.perimeterRings.map((ringCoords, ringIdx) => (
            <Polygon
              key={`perimeter-${fire.id}-ring-${ringIdx}`}
              paths={ringCoords}
              strokeColor="#dc2626"
              strokeOpacity={0.8}
              strokeWeight={2}
              fillColor="#ef4444"
              fillOpacity={0.25}
              geodesic={true}
            />
          ));
        })}

        {/* Render Wildfire Markers */}
        {this.props.f_reports && this.props.f_reports.map(fire => {
          const containment = fire.containment ?? 0;
          const activeAcres = fire.acres * (1 - (containment / 100));
          const isMostExpensive = this.props.mostExpensiveFireName === fire.name;
          const iconOpacity = isMostExpensive ? 1.0 : this.getOpacity(fire.containment);

          const fireIcon = getAnimatedFireIcon(
            activeAcres,
            containment,
            isMostExpensive,
            this.props.google
          );

          return (
            <Marker
              key={`fire-pin-${fire.id}`}
              position={fire.position}
              title={fire.name}
              opacity={iconOpacity}
              fire={fire}
              icon={{ url: fireIcon.url, anchor: fireIcon.anchor }}
              optimized={!fireIcon.isAnimated}
              zIndex={isMostExpensive ? 1000 : Math.min(900, Math.round(activeAcres / 200))}
              onClick={this.handleMarkerClick}
            />
          );
        })}

        {/* Wind Vectors Layer */}
        {this.state.windVectors.map((vector, index) => (
          <Marker
            key={`wind-${index}`}
            position={{ lat: vector.lat, lng: vector.lng }}
            icon={{
              url: getWindBarbURI(vector.speed, vector.direction),
              anchor: this.props.google ? new this.props.google.maps.Point(30, 30) : null
            }}
          />
        ))}

        {/* InfoWindow for Fires */}
        <InfoWindow
          marker={this.state.activeMarker}
          visible={this.state.showInfo}
          onClose={() => this.setState({ showInfo: false })}
        >
          <div style={{ minWidth: '220px', maxWidth: '280px', padding: '4px', fontFamily: 'system-ui, sans-serif' }}>
            {this.state.fireName ? (
              <>
                <h3 style={{ margin: '0 0 8px 0', paddingBottom: '6px', borderBottom: '1px solid #ddd', fontSize: '16px', lineHeight: '1.3' }}>
                  {this.state.fireName}
                </h3>

                <div style={{ display: 'flex', justifyContent: 'space-between', margin: '4px 0', fontSize: '14px' }}>
                  <span style={{ fontWeight: '600', color: '#555' }}>Acres Burned:</span>
                  <span>{this.state.fireAcres ? this.state.fireAcres.toLocaleString() : "Unknown"}</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', margin: '4px 0', fontSize: '14px' }}>
                  <span style={{ fontWeight: '600', color: '#555' }}>Containment:</span>
                  <span style={{ fontWeight: 'bold' }}>
                    {this.state.fireContain !== null && this.state.fireContain !== undefined
                      ? `${this.state.fireContain.toLocaleString()}%`
                      : "Unknown"}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', margin: '4px 0', fontSize: '14px' }}>
                  <span style={{ fontWeight: '600', color: '#555' }}>Days Burning:</span>
                  <span>{this.state.fireDuration ? this.state.fireDuration : "Unknown"}</span>
                </div>

                {this.state.rawFinalCost > 0 && (
                  <div style={{ marginTop: '12px', paddingTop: '8px', borderTop: '1px dotted #ccc' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px', fontSize: '13px', color: '#555' }}>
                      <span style={{ fontWeight: '600' }}>Budget Used:</span>
                      <span>{this.state.costToDate} / {this.state.finalCost}</span>
                    </div>
                    <Progress
                      value={this.state.rawCostToDate}
                      total={this.state.rawFinalCost}
                      color='orange'
                      size='tiny'
                      style={{ margin: '2px 0 0 0' }}
                    />
                  </div>
                )}
              </>
            ) : null}
          </div>
        </InfoWindow>
      </GoogleMap>
    );
  }
}

export default GoogleApiWrapper({
  apiKey: process.env.REACT_APP_GOOGLE_API_KEY
})(withRouter(MapFireReports));
