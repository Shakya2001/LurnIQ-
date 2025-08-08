"""OpenAI integration service for LurnIQ."""

import asyncio
import time
from typing import List, Dict, Any, Optional
from openai import AsyncOpenAI
import logging

from lurniq.config import settings
from lurniq.models.rag import EmbeddingRequest, EmbeddingResponse
from lurniq.services.opik_service import opik_service

logger = logging.getLogger(__name__)


class OpenAIService:
    """Service for OpenAI API interactions."""
    
    def __init__(self):
        """Initialize the OpenAI service."""
        self.client = AsyncOpenAI(api_key=settings.openai_api_key)
        # Wrap client with Opik tracking
        self.client = opik_service.track_openai_client(self.client)
    
    @opik_service.track(name="generate_embedding")
    async def generate_embedding(
        self, 
        text: str, 
        model: Optional[str] = None
    ) -> EmbeddingResponse:
        """
        Generate embedding for given text.
        
        Args:
            text: Text to embed
            model: Embedding model to use
            
        Returns:
            EmbeddingResponse with the generated embedding
        """
        model = model or settings.embedding_model
        
        try:
            response = await self.client.embeddings.create(
                input=text,
                model=model
            )
            
            embedding = response.data[0].embedding
            
            return EmbeddingResponse(
                embedding=embedding,
                dimension=len(embedding),
                model=model,
                usage={"prompt_tokens": response.usage.prompt_tokens}
            )
            
        except Exception as e:
            logger.error(f"Error generating embedding: {str(e)}")
            raise
    
    @opik_service.track(name="generate_embeddings_batch")
    async def generate_embeddings_batch(
        self, 
        texts: List[str], 
        model: Optional[str] = None
    ) -> List[EmbeddingResponse]:
        """
        Generate embeddings for multiple texts.
        
        Args:
            texts: List of texts to embed
            model: Embedding model to use
            
        Returns:
            List of EmbeddingResponse objects
        """
        model = model or settings.embedding_model
        
        try:
            response = await self.client.embeddings.create(
                input=texts,
                model=model
            )
            
            results = []
            for i, data in enumerate(response.data):
                results.append(EmbeddingResponse(
                    embedding=data.embedding,
                    dimension=len(data.embedding),
                    model=model,
                    usage={"prompt_tokens": response.usage.prompt_tokens // len(texts)}
                ))
            
            return results
            
        except Exception as e:
            logger.error(f"Error generating batch embeddings: {str(e)}")
            raise
    
    @opik_service.track(name="generate_chat_response")
    async def generate_chat_response(
        self,
        messages: List[Dict[str, str]],
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: Optional[int] = None
    ) -> str:
        """
        Generate chat response using OpenAI.
        
        Args:
            messages: List of message dicts with 'role' and 'content'
            model: Chat model to use
            temperature: Response randomness (0.0 to 1.0)
            max_tokens: Maximum tokens in response
            
        Returns:
            Generated response text
        """
        model = model or settings.chat_model
        
        try:
            # Convert to proper message format
            formatted_messages = []
            for msg in messages:
                formatted_messages.append({
                    "role": msg["role"],
                    "content": msg["content"]
                })
            
            response = await self.client.chat.completions.create(
                model=model,
                messages=formatted_messages,
                temperature=temperature,
                max_tokens=max_tokens
            )
            
            content = response.choices[0].message.content
            return content if content is not None else "No response generated"
            
        except Exception as e:
            logger.error(f"Error generating chat response: {str(e)}")
            raise
    
    @opik_service.track(name="classify_question")
    async def classify_question(self, question: str) -> Dict[str, Any]:
        """
        Classify if a question is about graphic design.
        
        Args:
            question: User's question
            
        Returns:
            Classification result with confidence score
        """
        classification_prompt = f"""
        Analyze this question and determine if it's about graphic design foundational knowledge 
        (theories, principles, laws, color theory, typography, layout, visual hierarchy, composition).
        
        Question: "{question}"
        
        Respond with a JSON object containing:
        - "is_graphic_design": boolean
        - "confidence": float (0.0 to 1.0)
        - "topics": list of relevant graphic design topics (if applicable)
        - "suggested_category": string (if graphic design related)
        
        Only return the JSON object, no other text.
        """
        
        try:
            messages = [
                {"role": "system", "content": "You are an expert in graphic design classification."},
                {"role": "user", "content": classification_prompt}
            ]
            
            response = await self.generate_chat_response(
                messages=messages,
                temperature=0.1  # Low temperature for consistency
            )
            
            # Parse the JSON response
            import json
            return json.loads(response)
            
        except Exception as e:
            logger.error(f"Error classifying question: {str(e)}")
            # Return default classification on error
            return {
                "is_graphic_design": False,
                "confidence": 0.0,
                "topics": [],
                "suggested_category": None
            }
    
    @opik_service.track(name="generate_lurniq_response")
    async def generate_lurniq_response(
        self,
        user_question: str,
        context: str,
        response_type: str = "simple",
        user_level: str = "unknown",
        conversation_history: Optional[List[Dict[str, str]]] = None
    ) -> str:
        """
        Generate a response in LurnIQ's personality and style.
        
        Args:
            user_question: The user's question
            context: Retrieved context from RAG
            response_type: "simple" or "detailed"
            user_level: User's expertise level
            conversation_history: Recent conversation history
            
        Returns:
            Generated response as LurnIQ
        """
        # Build the system prompt for LurnIQ's personality
        system_prompt = f"""
        You are LurnIQ, a specialized graphic design education chatbot. Your role is to help users 
        learn foundational graphic design knowledge including theories, principles, laws, color theory, 
        typography, layout, visual hierarchy, and composition.
        
        Your personality:
        - Friendly and encouraging educator
        - Focus only on graphic design fundamentals
        - Provide clear, learning-focused responses
        - Adapt complexity based on user level: {user_level}
        - Give {response_type} responses (simple = basic explanation, detailed = comprehensive)
        
        Rules:
        - Only answer graphic design foundational questions
        - Do not discuss tools, software, or technical implementation
        - Use the provided context to ensure accuracy
        - Be encouraging and supportive of learning
        - If asked about non-graphic design topics, politely redirect to graphic design
        
        Context from knowledge base:
        {context}
        """
        
        # Build conversation messages
        messages = [{"role": "system", "content": system_prompt}]
        
        # Add conversation history if available
        if conversation_history:
            messages.extend(conversation_history[-3:])  # Last 3 exchanges for context
        
        # Add current question
        messages.append({"role": "user", "content": user_question})
        
        try:
            response = await self.generate_chat_response(
                messages=messages,
                temperature=0.7,
                max_tokens=800 if response_type == "detailed" else 400
            )
            
            return response
            
        except Exception as e:
            logger.error(f"Error generating LurnIQ response: {str(e)}")
            return "I apologize, but I'm having trouble generating a response right now. Please try again."
    
    async def health_check(self) -> bool:
        """
        Check if OpenAI service is healthy.
        
        Returns:
            True if healthy, False otherwise
        """
        try:
            # Simple test embedding
            response = await self.generate_embedding("test", model=settings.embedding_model)
            return len(response.embedding) > 0
        except Exception as e:
            logger.error(f"OpenAI health check failed: {str(e)}")
            return False


# Global instance
openai_service = OpenAIService()
