#!/usr/bin/env python3
"""
Integration test script to check if context-aware chat is working properly.
This script tests the live API endpoints and requires the server to be running.
"""

import asyncio
import httpx
import json
import sys
from pathlib import Path
from typing import Optional

# Add the src directory to the Python path for imports
test_dir = Path(__file__).parent
src_dir = test_dir.parent / "src"
sys.path.insert(0, str(src_dir))

BASE_URL = "http://localhost:8000"


async def test_context_aware_chat():
    """Test context-aware chat functionality."""
    
    async with httpx.AsyncClient() as client:
        print("🧪 Testing Context-Aware Chat Functionality")
        print("=" * 50)
        
        # Test 1: First message in a new session
        print("\n📝 Test 1: First message - asking about color theory")
        
        first_message = {
            "message": "What is color theory in graphic design?",
            "user_id": "test_user_001",
            "session_id": None  # Will create new session
        }
        
        try:
            response = await client.post(f"{BASE_URL}/api/v1/chat", json=first_message)
            if response.status_code == 200:
                first_response = response.json()
                session_id = first_response.get("session_id")
                print(f"✅ First response received")
                print(f"📋 Session ID: {session_id}")
                print(f"🤖 Response preview: {first_response['message'][:100]}...")
                print(f"🏷️ Topics: {first_response.get('topics', [])}")
            else:
                print(f"❌ Error: {response.status_code} - {response.text}")
                return
        except Exception as e:
            print(f"❌ Error making first request: {e}")
            return
        
        # Test 2: Follow-up message using the same session (should have context)
        print("\n📝 Test 2: Follow-up message - asking for more details")
        
        follow_up_message = {
            "message": "Can you give me specific examples of complementary colors?",
            "user_id": "test_user_001",
            "session_id": session_id  # Use same session
        }
        
        try:
            response = await client.post(f"{BASE_URL}/api/v1/chat", json=follow_up_message)
            if response.status_code == 200:
                second_response = response.json()
                print(f"✅ Follow-up response received")
                print(f"🤖 Response preview: {second_response['message'][:100]}...")
                print(f"🏷️ Topics: {second_response.get('topics', [])}")
            else:
                print(f"❌ Error: {response.status_code} - {response.text}")
                return
        except Exception as e:
            print(f"❌ Error making follow-up request: {e}")
            return
        
        # Test 3: Get conversation history
        print("\n📝 Test 3: Retrieving conversation history")
        
        try:
            response = await client.get(f"{BASE_URL}/api/v1/chat/history/{session_id}")
            if response.status_code == 200:
                history = response.json()
                print(f"✅ Conversation history retrieved")
                print(f"📊 Message count: {history['message_count']}")
                print(f"👤 User ID: {history['session_info']['user_id']}")
                print(f"🔄 Interaction count: {history['session_info']['interaction_count']}")
                print(f"📚 Topics covered: {history['session_info']['topics_covered']}")
                
                # Show first few messages
                for i, msg in enumerate(history['messages'][:2]):
                    print(f"\n🗨️ Message {i+1}:")
                    print(f"   User: {msg['user_message'][:80]}...")
                    print(f"   Bot: {msg['bot_response'][:80]}...")
                    
            else:
                print(f"❌ Error getting history: {response.status_code} - {response.text}")
                return
        except Exception as e:
            print(f"❌ Error getting conversation history: {e}")
            return
        
        # Test 4: Test context awareness with a contextual question
        print("\n📝 Test 4: Context-aware question")
        
        contextual_message = {
            "message": "What about analogous colors? How do they work?",
            "user_id": "test_user_001",
            "session_id": session_id  # Use same session
        }
        
        try:
            response = await client.post(f"{BASE_URL}/api/v1/chat", json=contextual_message)
            if response.status_code == 200:
                third_response = response.json()
                print(f"✅ Context-aware response received")
                print(f"🤖 Response preview: {third_response['message'][:100]}...")
                print(f"🏷️ Topics: {third_response.get('topics', [])}")
                
                # Check if the response shows context awareness
                response_text = third_response['message'].lower()
                context_indicators = [
                    'continuing', 'following up', 'building on', 'as we discussed',
                    'previously mentioned', 'like i mentioned', 'similar to what'
                ]
                
                has_context = any(indicator in response_text for indicator in context_indicators)
                if has_context:
                    print("🎯 Response shows context awareness!")
                else:
                    print("⚠️ Response may not be using context effectively")
                    
            else:
                print(f"❌ Error: {response.status_code} - {response.text}")
                return
        except Exception as e:
            print(f"❌ Error making contextual request: {e}")
            return
        
        print("\n" + "=" * 50)
        print("🏁 Context-aware chat test completed!")


if __name__ == "__main__":
    asyncio.run(test_context_aware_chat())
