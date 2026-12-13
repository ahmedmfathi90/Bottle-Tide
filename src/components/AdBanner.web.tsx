import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export function AdBanner() {
  return (
    <View style={styles.placeholder}>
      <Text style={styles.placeholderText}>AdMob Banner Slot (Web Preview)</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    height: 40,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(4, 18, 31, 0.82)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(45, 212, 191, 0.22)',
  },
  placeholderText: {
    color: 'rgba(165, 243, 252, 0.45)',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
});
