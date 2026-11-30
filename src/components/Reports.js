import React, { Component } from 'react';
import { connect } from 'react-redux';
import Navbar from './Navbar';
import MapReports from './MapReports';
import { addReport } from '../actions';
import { Label, Icon, Menu, Popup, Button, Progress } from 'semantic-ui-react/dist/commonjs';

class Reports extends Component {
  state = {
    poopSizeSelect: "",
    filterReports: [],
    largeOnly: false,
    sizeFilter: "All",
    weather: "",
    weatherIcon: "",
    forecast: "",
    forecastIcon: "",
    hourLine1: "",
    hourLine2: "",
    mg: 4,
    isLoading: false,
    lastUpdated: null,
    activeIndex: null,
    centerGPS: JSON.parse(sessionStorage.getItem('last_known_gps')) || { lat: 41.8781, lng: -87.6298 },
    isPlaying: false
  };

  fetchEarthquakeData = () => {
    this.setState({ isLoading: true });

    const date1 = new Date();
    date1.setDate(date1.getDate() + 1);
    let d = date1.getDate();
    let m = date1.getMonth() + 1;
    let y = date1.getFullYear();
    const dateString = y + '-' + (m <= 9 ? '0' + m : m) + '-' + (d <= 9 ? '0' + d : d);

    const date = new Date();
    date.setDate(date.getDate() - 3);
    d = date.getDate();
    m = date.getMonth() + 1;
    y = date.getFullYear();
    const dateString1 = y + '-' + (m <= 9 ? '0' + m : m) + '-' + (d <= 9 ? '0' + d : d);

    const Q_URL = "https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&starttime=" + dateString1 + "&&endtime=" + dateString + "&eventtype=earthquake&minmagnitude=4";

    fetch(Q_URL)
      .then(resp => resp.json())
      .then(quakeResp => {
        if (!this._isMounted) return;
        this.props.addReport(quakeResp.features);

        const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

        this.setState({
          centerGPS: this.props.gps,
          filterReports: this.props.reports,
          sizeFilter: "All",
          isLoading: false,
          lastUpdated: timestamp
        });
      })
      .catch(error => {
        console.error("Error fetching USGS data:", error);
        if (this._isMounted) {
          this.setState({ isLoading: false });
        }
      });
  };

  componentDidMount() {
    this._isMounted = true;
    this.fetchEarthquakeData();

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          console.log("GPS Success:", position.coords.latitude, position.coords.longitude);
          const newGPS = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          if (this._isMounted) {
            this.setState({ centerGPS: newGPS });
          }
          sessionStorage.setItem('last_known_gps', JSON.stringify(newGPS));
        },
        (error) => {
          console.error("GPS Failed/Denied, code:", error.code, "message:", error.message);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    } else {
      console.warn("Geolocation is not supported by this browser.");
    }
  }

  componentWillUnmount() {
    this._isMounted = false;
    if (this.playbackInterval) {
      clearInterval(this.playbackInterval);
    }
  }

  handleMg = (e) => {
    if (this.playbackInterval) {
      clearInterval(this.playbackInterval);
      this.playbackInterval = null;
    }
    this.setState({
      mg: Number(e.target.value),
      isPlaying: false,
      activeIndex: null
    });
  };

  playSeismicSequence = () => {
    if (this.state.isPlaying) {
      clearInterval(this.playbackInterval);
      this.setState({ isPlaying: false, activeIndex: null });
      return;
    }

    const displayedReports = this.getMemoizedReports();
    if (displayedReports.length === 0) return;

    this.setState({ isPlaying: true, activeIndex: 0 });

    this.playbackInterval = setInterval(() => {
      if (!this._isMounted) {
        clearInterval(this.playbackInterval);
        return;
      }
      this.setState(prevState => {
        if (prevState.activeIndex >= displayedReports.length - 1) {
          clearInterval(this.playbackInterval);
          return { isPlaying: false, activeIndex: null };
        }
        return { activeIndex: prevState.activeIndex + 1 };
      });
    }, 750);
  };

  getMemoizedReports = () => {
    if (
      !this.memoizedReports ||
      this.lastMg !== this.state.mg ||
      this.lastReports !== this.props.reports
    ) {
      this.memoizedReports = this.props.reports
        .filter(r => r.properties.mag >= this.state.mg)
        .sort((a, b) => a.properties.time - b.properties.time)
        .map(r => ({
          ...r,
          cachedPosition: { lat: r.geometry.coordinates[1], lng: r.geometry.coordinates[0] }
        }));

      this.lastMg = this.state.mg;
      this.lastReports = this.props.reports;
    }
    return this.memoizedReports;
  };

  render() {
    const displayedReports = this.getMemoizedReports();

    let progressPercent = 0;
    if (this.state.activeIndex !== null && displayedReports.length > 1) {
      progressPercent = (this.state.activeIndex / (displayedReports.length - 1)) * 100;
    }

    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', width: '100vw', overflow: 'hidden' }}>
        <Navbar
          onRefresh={this.fetchEarthquakeData}
          isRefreshing={this.state.isLoading}
        />
        <Menu inverted color='grey' size='mini' style={{ margin: 0, borderRadius: 0, flexShrink: 0, minHeight: 'auto' }}>
          <Menu.Item>
            <Label size='large' color='orange'>
              <Icon name='warning sign' />
              {this.props.reports.length > 0
                ? ` Significant earthquakes in the past 72hrs: ${displayedReports.length}`
                : "No Earthquake In Last 72hrs!"}
            </Label>
          </Menu.Item>

          {this.props.reports.length > 0 ? (
            <Menu.Item>
              <Popup
                content='Show only earthquakes at or over magnitude'
                trigger={
                  <div>
                    <div>M {this.state.mg}</div>
                    <input type='range' min={4} max={10} value={this.state.mg} onChange={this.handleMg} />
                  </div>
                }
              />
            </Menu.Item>
          ) : null}

          {this.props.reports.length > 0 && (
            <Menu.Item>
              <Popup
                content='See events chronologically'
                trigger={
                  <Button
                    icon={this.state.isPlaying ? 'stop' : 'play'}
                    color={this.state.isPlaying ? 'red' : 'green'}
                    size='mini'
                    content={this.state.isPlaying ? 'Stop' : 'Play Timeline'}
                    onClick={this.playSeismicSequence}
                    compact
                  />
                }
              />
            </Menu.Item>
          )}

          {this.state.activeIndex !== null && (
            <Menu.Item style={{ flexGrow: 1, padding: '0 20px' }}>
              <Progress
                percent={progressPercent}
                color='red'
                size='tiny'
                style={{ margin: 0, width: '30%' }}
                active={this.state.isPlaying}
              />
            </Menu.Item>
          )}

          <Menu.Menu position='right'>
            {this.state.lastUpdated && (
              <Menu.Item style={{ color: '#ffb3b3' }}>
                Updated: {this.state.lastUpdated}
              </Menu.Item>
            )}
          </Menu.Menu>
        </Menu>

        <div style={{ flex: 1, position: 'relative', width: '100%' }}>
          <MapReports
            reports={displayedReports}
            centerGPS={this.state.centerGPS}
            activeIndex={this.state.activeIndex}
          />
        </div>
      </div>
    );
  }
}

const mapStateToProps = state => {
  return {
    reports: state.reports,
    user: state.users
  };
};

export default connect(mapStateToProps, { addReport })(Reports);
