"use client";

import {
  Activity,
  Crosshair,
  Globe,
  MapIcon,
  Navigation,
  PlaneTakeoff,
  Route,
  Sigma,
} from "lucide-react";
import {
  type FlowChannel,
  FlowDiagram,
  type FlowEdge,
  type FlowNode,
} from "./flow-diagram";

// From the simple_ekf README in as2_state_estimator/plugins/simple_ekf and
// its plugin_default.yaml. Settings are named relative to the simple_ekf block.

const NODE_W = 196;

const nodes: FlowNode[] = [
  {
    id: "imu",
    x: 0,
    y: 0,
    title: "IMU",
    subtitle: "predict_topic",
    icon: Activity,
  },
  {
    id: "absolute",
    x: 0,
    y: 110,
    title: "Absolute source",
    subtitle: "is_odometry: false",
    icon: Crosshair,
  },
  {
    id: "drifting",
    x: 0,
    y: 220,
    title: "Drifting source",
    subtitle: "is_odometry: true",
    icon: Route,
  },
  {
    id: "platform",
    x: 0,
    y: 330,
    title: "Aerial platform",
    subtitle: "platform_topic",
    icon: PlaneTakeoff,
  },
  {
    id: "ekf",
    x: 320,
    y: 165,
    title: "simple_ekf",
    subtitle: "16 states",
    icon: Sigma,
  },
  {
    id: "earth_map",
    x: 640,
    y: 55,
    title: "earth → map",
    subtitle: "set once",
    icon: Globe,
  },
  {
    id: "map_odom",
    x: 640,
    y: 165,
    title: "map → odom",
    subtitle: "absolute corrections",
    icon: MapIcon,
  },
  {
    id: "odom_base",
    x: 640,
    y: 275,
    title: "odom → base_link",
    subtitle: "smooth, drifts",
    icon: Navigation,
  },
];

const edges: FlowEdge[] = [
  {
    id: "imu-ekf",
    source: "imu",
    target: "ekf",
    from: "right",
    to: "left",
    toSlot: "start",
    channel: "imu",
    label: "predict",
  },
  {
    id: "ekf-odom-imu",
    source: "ekf",
    target: "odom_base",
    from: "right",
    to: "left",
    fromSlot: "end",
    toSlot: "start",
    channel: "imu",
  },
  {
    id: "absolute-ekf",
    source: "absolute",
    target: "ekf",
    from: "right",
    to: "left",
    channel: "absolute",
    label: "correct",
  },
  {
    id: "ekf-map-odom",
    source: "ekf",
    target: "map_odom",
    from: "right",
    to: "left",
    channel: "absolute",
  },
  {
    id: "drifting-ekf",
    source: "drifting",
    target: "ekf",
    from: "right",
    to: "left",
    toSlot: "end",
    channel: "drifting",
    label: "correct",
  },
  {
    id: "ekf-odom-drifting",
    source: "ekf",
    target: "odom_base",
    from: "bottom",
    to: "left",
    fromSlot: "end",
    toSlot: "end",
    channel: "drifting",
  },
  {
    id: "ekf-earth-map",
    source: "ekf",
    target: "earth_map",
    from: "right",
    to: "left",
    fromSlot: "start",
    channel: "first_pose",
    label: "first pose",
  },
  {
    id: "platform-ekf",
    source: "platform",
    target: "ekf",
    from: "right",
    to: "bottom",
    toSlot: "start",
    channel: "preflight",
    label: "pre-flight",
  },
];

const channels: Record<string, FlowChannel> = {
  imu: {
    title: "Prediction",
    description:
      "Each IMU message predicts the state forward: position, velocity and the attitude quaternion. Between corrections the motion comes from here, so it lands in odom → base_link.",
    topics: ["predict_topic", "imu_params"],
    publishers: ["The IMU, on sensor_measurements/imu by default"],
    subscribers: ["odom → base_link"],
  },
  absolute: {
    title: "Absolute corrections",
    description:
      "A source that doesn't drift, like motion capture or a global localizer, pulls the estimate back to where the drone is. Its corrections land in map → odom, so odom → base_link stays smooth.",
    topics: [
      "<source>.is_odometry: false",
      "<source>.position_covariance",
      "<source>.orientation_covariance",
    ],
    publishers: ["Motion capture", "Global localization"],
    subscribers: ["map → odom"],
  },
  drifting: {
    title: "Drifting corrections",
    description:
      "A source that drifts, like visual or lidar odometry, corrects odom → base_link instead, so its drift never reaches map → odom.",
    topics: ["<source>.is_odometry: true"],
    publishers: [
      "Visual odometry",
      "Lidar odometry",
      "The platform's odometry",
    ],
    subscribers: ["odom → base_link"],
  },
  first_pose: {
    title: "Placing map",
    description:
      "The first pose of a source with set_earth_map places map in earth, once. When that pose is in earth, map takes only its position and yaw by default and stays level, because the filter takes gravity along the z axis of map.",
    topics: ["<source>.set_earth_map", "earth_map_transform.fix_map_attitude"],
    publishers: ["The first pose of that source"],
    subscribers: ["earth → map"],
  },
  preflight: {
    title: "Pre-flight correction",
    description:
      "Off by default. With platform_topic set, the filter holds the state at preflight_correction's pose until the drone first goes offboard, so the IMU biases settle on the ground.",
    topics: ["platform_topic", "use_arm", "preflight_correction"],
    publishers: ["The aerial platform, on platform/info"],
    subscribers: ["The whole state, until the first flight"],
  },
};

/** How simple_ekf turns each kind of input into the TF tree. */
export function SimpleEkfFlow() {
  return (
    <FlowDiagram
      nodes={nodes}
      edges={edges}
      channels={channels}
      aspectRatio={2}
      nodeWidth={NODE_W}
      labels={{
        channels: "Paths through the filter",
        topics: "Settings, under simple_ekf",
        publishers: "From",
        subscribers: "Lands in",
      }}
      ariaLabel="The simple_ekf filter predicts with the IMU and corrects with its sources. Absolute sources correct map to odom, drifting sources and the IMU end up in odom to base_link, and the first pose of a source places earth to map. With platform_topic set, the aerial platform's status enables a correction before the first flight."
      caption="How simple_ekf turns its inputs into the TF tree. Select a path to see its settings."
    />
  );
}
